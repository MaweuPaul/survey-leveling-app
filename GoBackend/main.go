package main

import (
	"gobackend/config"
	"gobackend/routes"
	"net/http"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Allow all configured origins
		allowedOrigins := []string{
			os.Getenv("ORIGIN1"),
			os.Getenv("CLIENT_URL"),
			"http://localhost:5173",
		}

		origin := c.Request.Header.Get("Origin")
		allowed := false
		for _, o := range allowedOrigins {
			if o != "" && strings.EqualFold(o, origin) {
				allowed = true
				break
			}
		}

		if allowed {
			c.Header("Access-Control-Allow-Origin", origin)
		}
		c.Header("Access-Control-Allow-Credentials", "true")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Origin, Content-Type, Authorization, Accept")

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

func main() {
	godotenv.Load()
	config.ConnectDB()

	r := gin.Default()
	r.SetTrustedProxies(nil)
	r.Use(corsMiddleware())
	routes.SetupRoutes(r)
	r.Run(":" + os.Getenv("PORT"))
}

