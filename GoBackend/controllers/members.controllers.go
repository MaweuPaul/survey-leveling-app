package controllers

import (
	"gobackend/models"
	"gobackend/services"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func CreateMember(c *gin.Context) {
	projectID, err := primitive.ObjectIDFromHex(c.Param("projectId"))
	if err != nil {
		c.JSON(400, gin.H{"error": "invalid project id"})
		return
	}

	var body struct {
		UserID primitive.ObjectID `json:"userId"`
		Role   string             `json:"role"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(400, gin.H{"error": err.Error()})
		return
	}

	createdMember, err := services.AddMember(projectID, body.UserID, body.Role)
	if err != nil {
		c.JSON(500, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Member added successfully", "member": createdMember})
}

// update member
func UpdateMember(c *gin.Context) {
	projectID, err := primitive.ObjectIDFromHex(c.Param("projectId"))
	if err != nil {
		c.JSON(400, gin.H{"error": "invalid project id"})
		return
	}
	userID, err := primitive.ObjectIDFromHex(c.Param("userId"))
	if err != nil {
		c.JSON(400, gin.H{"error": "invalid user id"})
		return
	}
	var input struct {
		Role string `json:"role"`
	}
	c.ShouldBindJSON(&input)

	err = services.UpdateMemberRole(projectID, userID, input.Role)
	if err != nil {
		c.JSON(500, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Member role updated successfully"})
}

// get members of a project
func GetProjectMembers(c *gin.Context) {
	projectID, err := primitive.ObjectIDFromHex(c.Param("projectId"))
	if err != nil {
		c.JSON(400, gin.H{"error": "invalid project id"})
		return
	}
	members, err := services.GetProjectMemebers(projectID)
	if err != nil {
		c.JSON(500, gin.H{"error": err.Error()})
		return
	}
	if members == nil {
		members = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, gin.H{"members": members})
}

// remove member
func RemoveMember(c *gin.Context) {
	projectID, err := primitive.ObjectIDFromHex(c.Param("projectId"))
	if err != nil {
		c.JSON(400, gin.H{"error": "invalid project id"})
		return
	}
	userID, err := primitive.ObjectIDFromHex(c.Param("userId"))
	if err != nil {
		c.JSON(400, gin.H{"error": "invalid user id"})
		return
	}
	err = services.RemoveMember(projectID, userID)
	if err != nil {
		c.JSON(500, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Member removed successfully"})
}
