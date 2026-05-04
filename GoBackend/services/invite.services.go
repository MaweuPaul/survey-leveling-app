package services

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"gobackend/config"
	"gobackend/models"
	"gobackend/utils"
	"os"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// SearchUsers finds users matching the email query, excluding existing project members
// and the caller. Filters by company if the caller is found.
func SearchUsers(callerID primitive.ObjectID, projectID primitive.ObjectID, emailQuery string) ([]models.UserSearchResult, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	usersCol := config.GetCollection("users")

	// 1. Try to get caller's company (non-fatal if not found)
	var caller models.User
	companyFilter := bson.M{}
	if err := usersCol.FindOne(ctx, bson.M{"_id": callerID}).Decode(&caller); err == nil {
		if caller.Company != "" {
			companyFilter = bson.M{"company": caller.Company}
		}
	}

	// 2. Get existing member userIDs for this project
	membersCol := config.GetCollection("members")
	cursor, err := membersCol.Find(ctx, bson.M{"projectId": projectID})
	if err != nil {
		return nil, fmt.Errorf("failed to query members: %v", err)
	}
	defer cursor.Close(ctx)

	var members []models.Member
	if err := cursor.All(ctx, &members); err != nil {
		return nil, fmt.Errorf("failed to decode members: %v", err)
	}

	excludedIDs := []primitive.ObjectID{callerID}
	for _, m := range members {
		excludedIDs = append(excludedIDs, m.UserID)
	}

	// 3. Search users by email prefix, optionally filtered by company
	projection := bson.M{"firstName": 1, "lastName": 1, "email": 1, "role": 1}
	filter := bson.M{
		"_id":   bson.M{"$nin": excludedIDs},
		"email": bson.M{"$regex": primitive.Regex{Pattern: strings.ToLower(emailQuery), Options: "i"}},
	}
	for k, v := range companyFilter {
		filter[k] = v
	}

	opts := options.Find().SetProjection(projection).SetLimit(10)
	resCursor, err := usersCol.Find(ctx, filter, opts)
	if err != nil {
		return nil, fmt.Errorf("search failed: %v", err)
	}
	defer resCursor.Close(ctx)

	var results []models.UserSearchResult
	if err := resCursor.All(ctx, &results); err != nil {
		return nil, fmt.Errorf("failed to decode results: %v", err)
	}
	if results == nil {
		results = []models.UserSearchResult{}
	}

	return results, nil
}

// InviteUser either adds an existing user as a member or sends an invite email.
func InviteUser(callerID primitive.ObjectID, projectID primitive.ObjectID, email, role string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	usersCol := config.GetCollection("users")

	// Get caller's company (non-fatal if not found)
	var caller models.User
	callerCompany := ""
	if err := usersCol.FindOne(ctx, bson.M{"_id": callerID}).Decode(&caller); err == nil {
		callerCompany = caller.Company
	}

	// Check if the target user already exists
	var existing models.User
	err := usersCol.FindOne(ctx, bson.M{"email": bson.M{
		"$regex": primitive.Regex{Pattern: "^" + email + "$", Options: "i"},
	}}).Decode(&existing)

	if err == nil {
		// User exists — add them directly as a member
		_, addErr := AddMember(projectID, existing.ID, role)
		if addErr != nil {
			return "", addErr
		}
		return "existing_user_added", nil
	}

	// User doesn't exist — generate an invite token
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return "", fmt.Errorf("failed to generate token: %v", err)
	}
	token := hex.EncodeToString(tokenBytes)

	invite := models.InviteToken{
		ID:        primitive.NewObjectID(),
		Token:     token,
		ProjectID: projectID,
		Email:     strings.ToLower(email),
		Role:      role,
		Company:   callerCompany,
		Used:      false,
		ExpiresAt: time.Now().Add(48 * time.Hour),
		CreatedAt: time.Now(),
	}

	invitesCol := config.GetCollection("invitetokens")
	if _, err := invitesCol.InsertOne(ctx, invite); err != nil {
		return "", fmt.Errorf("failed to store invite: %v", err)
	}

	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:5173"
	}
	inviteLink := fmt.Sprintf("%s/register?invite=%s", frontendURL, token)

	if err := utils.SendInviteEmail(email, inviteLink, caller.Company); err != nil {
		return "", fmt.Errorf("failed to send invite email: %v", err)
	}

	return "invite_sent", nil
}

// AcceptInvite validates the invite token, adds the user as a member, and marks the token used.
func AcceptInvite(token string, userID primitive.ObjectID) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	invitesCol := config.GetCollection("invitetokens")

	var invite models.InviteToken
	err := invitesCol.FindOne(ctx, bson.M{
		"token":     token,
		"used":      false,
		"expiresAt": bson.M{"$gt": time.Now()},
	}).Decode(&invite)
	if err != nil {
		return fmt.Errorf("invalid or expired invite token")
	}

	// Add the new user as a member
	if _, err := AddMember(invite.ProjectID, userID, invite.Role); err != nil {
		return fmt.Errorf("failed to add member: %v", err)
	}

	// Mark token as used
	_, err = invitesCol.UpdateOne(ctx,
		bson.M{"_id": invite.ID},
		bson.M{"$set": bson.M{"used": true}},
	)
	return err
}

// ListInvites returns all invite tokens for a project.
func ListInvites(projectID primitive.ObjectID) ([]models.InviteToken, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	invitesCol := config.GetCollection("invitetokens")
	cursor, err := invitesCol.Find(ctx, bson.M{"projectId": projectID},
		options.Find().SetSort(bson.M{"createdAt": -1}),
	)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var invites []models.InviteToken
	if err := cursor.All(ctx, &invites); err != nil {
		return nil, err
	}
	if invites == nil {
		invites = []models.InviteToken{}
	}
	return invites, nil
}

// RevokeInvite permanently deletes an invite token.
func RevokeInvite(inviteID primitive.ObjectID, projectID primitive.ObjectID) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	invitesCol := config.GetCollection("invitetokens")
	res, err := invitesCol.DeleteOne(ctx, bson.M{"_id": inviteID, "projectId": projectID})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return fmt.Errorf("invite not found")
	}
	return nil
}

// ResendInvite deletes the old token and sends a fresh invite email.
func ResendInvite(callerID primitive.ObjectID, inviteID primitive.ObjectID, projectID primitive.ObjectID) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	invitesCol := config.GetCollection("invitetokens")

	// Find the existing invite
	var old models.InviteToken
	if err := invitesCol.FindOne(ctx, bson.M{"_id": inviteID, "projectId": projectID}).Decode(&old); err != nil {
		return fmt.Errorf("invite not found")
	}

	// Delete old token
	if _, err := invitesCol.DeleteOne(ctx, bson.M{"_id": inviteID}); err != nil {
		return err
	}

	// Get caller company
	usersCol := config.GetCollection("users")
	var caller models.User
	callerCompany := ""
	if err := usersCol.FindOne(ctx, bson.M{"_id": callerID}).Decode(&caller); err == nil {
		callerCompany = caller.Company
	}

	// Generate fresh token
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return fmt.Errorf("failed to generate token: %v", err)
	}
	token := hex.EncodeToString(tokenBytes)

	newInvite := models.InviteToken{
		ID:        primitive.NewObjectID(),
		Token:     token,
		ProjectID: projectID,
		Email:     old.Email,
		Role:      old.Role,
		Company:   callerCompany,
		Used:      false,
		ExpiresAt: time.Now().Add(48 * time.Hour),
		CreatedAt: time.Now(),
	}
	if _, err := invitesCol.InsertOne(ctx, newInvite); err != nil {
		return fmt.Errorf("failed to store new invite: %v", err)
	}

	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:5173"
	}
	inviteLink := fmt.Sprintf("%s/register?invite=%s", frontendURL, token)

	return utils.SendInviteEmail(old.Email, inviteLink, callerCompany)
}
