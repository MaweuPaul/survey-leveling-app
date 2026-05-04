package middlewares

import (
	"context"
	"gobackend/config"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func ProjectMemberMiddleware(c *gin.Context) {
	userId := c.GetString("userId")
	projectId := c.Param("projectId")

	// convert to ObjectIDs to match how members are stored
	userObjID, err := primitive.ObjectIDFromHex(userId)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid user id"})
		return
	}

	projectObjID, err := primitive.ObjectIDFromHex(projectId)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "invalid project id"})
		return
	}

	// Check if the user is the project owner
	var project struct {
		Owner primitive.ObjectID `bson:"owner"`
	}
	err = config.GetCollection("projects").FindOne(
		context.Background(),
		bson.M{"_id": projectObjID},
	).Decode(&project)

	if err == nil && project.Owner == userObjID {
		c.Set("role", "owner")
		c.Next()
		return
	}

	// If not the owner, check if they are in the members collection
	var member struct {
		Role string `bson:"role"`
	}

	err = config.GetCollection("members").FindOne(
		context.Background(),
		bson.M{
			"userId":    userObjID,
			"projectId": projectObjID,
		},
	).Decode(&member)

	if err != nil {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "not a member of this project"})
		return
	}

	c.Set("role", member.Role)
	c.Next()
}
func RequireRole(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		role := c.GetString("role")
		for _, r := range roles {
			if role == r {
				c.Next()
				return
			}
		}
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "insufficient permissions"})
	}
}
