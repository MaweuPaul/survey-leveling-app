package services

import (
	"context"
	"fmt"
	"gobackend/config"
	"gobackend/models"

	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func AddMember(projectID, userID primitive.ObjectID, role string) (models.Member, error) {

	// 1. validate role
	validRoles := []string{"owner", "editor", "viewer"}
	isValid := false
	for _, r := range validRoles {
		if r == role {
			isValid = true
			break
		}
	}

	if !isValid {
		return models.Member{}, fmt.Errorf("invalid role")
	}

	// 2. check if already a member
	collection := config.GetCollection("members")
	ctx := context.Background()

	var existing models.Member
	err := collection.FindOne(ctx, bson.M{
		"projectId": projectID,
		"userId":    userID,
	}).Decode(&existing)

	if err == nil {
		return models.Member{}, fmt.Errorf("user is already a member")
	}

	// 3. create member
	member := models.Member{
		ID:        primitive.NewObjectID(),
		ProjectID: projectID,
		UserID:    userID,
		Role:      role,
		JoinedAt:  time.Now(),
	}

	// 4. insert into MongoDB
	_, err = collection.InsertOne(ctx, member)
	if err != nil {
		return models.Member{}, fmt.Errorf("failed to add member: %v", err)
	}

	return member, nil
}

// GetProjectMemebers returns all members of a project, enriched with user details.
func GetProjectMemebers(projectID primitive.ObjectID) ([]map[string]interface{}, error) {
	membersCol := config.GetCollection("members")
	usersCol := config.GetCollection("users")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	// Fetch raw member records
	cursor, err := membersCol.Find(ctx, bson.M{"projectId": projectID})
	if err != nil {
		return nil, fmt.Errorf("failed to query members: %v", err)
	}
	defer cursor.Close(ctx)

	var members []models.Member
	if err := cursor.All(ctx, &members); err != nil {
		return nil, fmt.Errorf("failed to decode members: %v", err)
	}

	// Enrich each member with user details
	result := make([]map[string]interface{}, 0, len(members))
	for _, m := range members {
		var user models.User
		userErr := usersCol.FindOne(ctx, bson.M{"_id": m.UserID}).Decode(&user)

		entry := map[string]interface{}{
			"id":        m.ID,
			"projectId": m.ProjectID,
			"userId":    m.UserID,
			"role":      m.Role,
			"joinedAt":  m.JoinedAt,
		}
		if userErr == nil {
			entry["firstName"] = user.FirstName
			entry["lastName"] = user.LastName
			entry["email"] = user.Email
		}
		result = append(result, entry)
	}

	return result, nil
}


func RemoveMember(projectID, userID primitive.ObjectID) error {

	collection := config.GetCollection("members")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	result, err := collection.DeleteOne(ctx, bson.M{
		"projectId": projectID,
		"userId":    userID,
	})
	if err != nil {
		return fmt.Errorf("failed to remove member: %v", err)
	}

	if result.DeletedCount == 0 {
		return fmt.Errorf("member not found")
	}

	if result.DeletedCount == 1 {
		fmt.Printf("Successfully removed member with userID %s from project %s\n", userID.Hex(), projectID.Hex())
	}
	return nil
}

func UpdateMemberRole(projectID, userID primitive.ObjectID, newRole string) error {

	// 1. validate role
	validRoles := []string{"owner", "editor", "viewer"}
	isValid := false

	for _, r := range validRoles {
		if r == newRole {
			isValid = true
			break
		}
	}

	if !isValid {
		return fmt.Errorf("invalid role")
	}

	collection := config.GetCollection("members")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	result, err := collection.UpdateOne(ctx, bson.M{
		"projectId": projectID,
		"userId":    userID,
	}, bson.M{
		"$set": bson.M{"role": newRole},
	})
	if err != nil {
		return fmt.Errorf("failed to update member role: %v", err)
	}
	if result.ModifiedCount == 0 {
		return fmt.Errorf("member not found or role not changed")
	}

	return nil
}
