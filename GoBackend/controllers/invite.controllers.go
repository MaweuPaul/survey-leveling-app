package controllers

import (
	"gobackend/services"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

// GET /projects/:projectId/members/search?email=<query>
func SearchMembers(c *gin.Context) {
	projectID, err := primitive.ObjectIDFromHex(c.Param("projectId"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid project id"})
		return
	}

	callerIDStr, _ := c.Get("userId")
	callerID, err := primitive.ObjectIDFromHex(callerIDStr.(string))
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid user in token"})
		return
	}

	emailQuery := c.Query("email")
	if emailQuery == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "email query param is required"})
		return
	}

	results, err := services.SearchUsers(callerID, projectID, emailQuery)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"users": results})
}

// POST /projects/:projectId/members/invite
// Body: { "email": "...", "role": "editor" }
func InviteMember(c *gin.Context) {
	projectID, err := primitive.ObjectIDFromHex(c.Param("projectId"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid project id"})
		return
	}

	callerIDStr, _ := c.Get("userId")
	callerID, err := primitive.ObjectIDFromHex(callerIDStr.(string))
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid user in token"})
		return
	}

	var body struct {
		Email string `json:"email" binding:"required,email"`
		Role  string `json:"role" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result, err := services.InviteUser(callerID, projectID, body.Email, body.Role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if result == "existing_user_added" {
		c.JSON(http.StatusOK, gin.H{"message": "User found and added to project"})
	} else {
		c.JSON(http.StatusOK, gin.H{"message": "Invite email sent"})
	}
}

// POST /members/accept-invite
// Called by Node.js after a new user registers with an invite token.
// Body: { "token": "...", "userId": "..." }
func AcceptInvite(c *gin.Context) {
	var body struct {
		Token  string `json:"token" binding:"required"`
		UserID string `json:"userId" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID, err := primitive.ObjectIDFromHex(body.UserID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid userId"})
		return
	}

	if err := services.AcceptInvite(body.Token, userID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Invite accepted, member added"})
}
