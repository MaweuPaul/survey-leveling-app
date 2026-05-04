package middlewares

import (
	"fmt"
	"gobackend/utils"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// Accepts JWT from cookie or Authorization: Bearer header (for cross-domain requests)
func AuthMiddleware(c *gin.Context) {
	var accessToken string
	var source string

	// 1. Try cookie first (same-domain dev)
	if cookie, err := c.Cookie("accessToken"); err == nil && cookie != "" {
		accessToken = cookie
		source = "Cookie"
	}

	// 2. Fall back to Authorization header (cross-domain production)
	if accessToken == "" {
		authHeader := c.GetHeader("Authorization")
		if strings.HasPrefix(authHeader, "Bearer ") {
			accessToken = strings.TrimPrefix(authHeader, "Bearer ")
			source = "Header"
		}
	}

	if accessToken == "" {
		fmt.Printf("[DEBUG-AUTH] Unauthorized request to %s: No accessToken found in cookies or Bearer header\n", c.Request.URL.Path)
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
			"error": "unauthorized",
		})
		return
	}

	fmt.Printf("[DEBUG-AUTH] Request to %s: Found token via %s\n", c.Request.URL.Path, source)

	claims, err := utils.ValidateToken(accessToken)
	if err != nil {
		fmt.Printf("[DEBUG-AUTH] Token validation failed for %s: %v\n", c.Request.URL.Path, err)
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
			"error": "invalid or expired token",
		})
		return
	}

	c.Set("userId", claims["userId"])
	c.Next()
}
