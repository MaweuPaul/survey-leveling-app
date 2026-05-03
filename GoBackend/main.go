package main

import (
	"gobackend/config"
	"gobackend/routes"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	godotenv.Load()
	config.ConnectDB()

	r := gin.Default()
	r.SetTrustedProxies(nil)
	routes.SetupRoutes(r)
	r.Run(":" + os.Getenv("PORT"))
}
