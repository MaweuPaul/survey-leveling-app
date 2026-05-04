package middlewares

import (
	"gobackend/utils"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// Accepts JWT from cookie or Authorization: Bearer header (for cross-domain requests)
func AuthMiddleware(c *gin.Context) {
	var accessToken string

	// 1. Try cookie first (same-domain dev)
	if cookie, err := c.Cookie("accessToken"); err == nil && cookie != "" {
		accessToken = cookie
	}

	// 2. Fall back to Authorization header (cross-domain production)
	if accessToken == "" {
		authHeader := c.GetHeader("Authorization")
		if strings.HasPrefix(authHeader, "Bearer ") {
			accessToken = strings.TrimPrefix(authHeader, "Bearer ")
		}
	}

	if accessToken == "" {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
			"error": "unauthorized",
		})
		return
	}

	claims, err := utils.ValidateToken(accessToken)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
			"error": "invalid or expired token",
		})
		return
	}

	c.Set("userId", claims["userId"])
	c.Next()
}
