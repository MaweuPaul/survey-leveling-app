package config

import (
	"context"
	"log"
	"os"
	"time"

	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var DB *mongo.Database

func ConnectDB() {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	client, err := mongo.Connect(ctx, options.Client().ApplyURI(os.Getenv("MONGODB_URI")))
	if err != nil {
		log.Fatal("Failed to connect to MongoDB:", err)
	}

	DB = client.Database(os.Getenv("DB_NAME"))
	log.Println("Connected to MongoDB!")
}

func GetCollection(collectionName string) *mongo.Collection {

	return DB.Collection(collectionName)
}
