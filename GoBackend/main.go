package main

import (
	"gobackend/config"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/mongo"
)

var DB *mongo.Database

func main() {
	godotenv.Load()
	config.ConnectDB()

	r := gin.Default()
	r.SetTrustedProxies(nil)
	r.Run(":" + os.Getenv("PORT"))
}
