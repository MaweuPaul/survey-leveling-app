package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// Project mirrors the projects collection written by Node.js
type Project struct {
	ID    primitive.ObjectID `bson:"_id"`
	Owner primitive.ObjectID `bson:"owner"`
	Name  string             `bson:"name"`
}

// Member mirrors the members collection
type Member struct {
	ID        primitive.ObjectID `bson:"_id"`
	ProjectID primitive.ObjectID `bson:"projectId"`
	UserID    primitive.ObjectID `bson:"userId"`
	Role      string             `bson:"role"`
	JoinedAt  time.Time          `bson:"joinedAt"`
}

func main() {
	// Load env from parent directory
	if err := godotenv.Load("../.env"); err != nil {
		log.Println("No .env found in parent dir, trying current dir")
		godotenv.Load(".env")
	}

	uri := os.Getenv("MONGODB_URI")
	if uri == "" {
		log.Fatal("MONGODB_URI is not set")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	client, err := mongo.Connect(ctx, options.Client().ApplyURI(uri))
	if err != nil {
		log.Fatal("Failed to connect:", err)
	}
	defer client.Disconnect(ctx)

	db := client.Database("surveyor")
	membersCol := db.Collection("members")
	projectsCol := db.Collection("projects")

	zeroID := primitive.NilObjectID

	// 1. Find all broken member docs (projectId is zero)
	cursor, err := membersCol.Find(ctx, bson.M{"projectId": zeroID})
	if err != nil {
		log.Fatal("Failed to find broken members:", err)
	}
	defer cursor.Close(ctx)

	var brokenMembers []Member
	if err := cursor.All(ctx, &brokenMembers); err != nil {
		log.Fatal("Failed to decode broken members:", err)
	}

	if len(brokenMembers) == 0 {
		fmt.Println("✅ No broken member documents found. Migration not needed.")
		return
	}

	fmt.Printf("Found %d broken member document(s) with zero projectId.\n\n", len(brokenMembers))

	fixed := 0
	deleted := 0

	for _, m := range brokenMembers {
		// 2. Find the project owned by this user
		var project Project
		err := projectsCol.FindOne(ctx, bson.M{"owner": m.UserID}).Decode(&project)

		if err != nil {
			// Can't determine project — delete the broken record
			fmt.Printf("  ⚠ No project found for userId=%s — deleting orphaned member doc\n", m.UserID.Hex())
			membersCol.DeleteOne(ctx, bson.M{"_id": m.ID})
			deleted++
			continue
		}

		// 3. Check if a correct member doc already exists for this user+project
		var existing Member
		existErr := membersCol.FindOne(ctx, bson.M{
			"projectId": project.ID,
			"userId":    m.UserID,
		}).Decode(&existing)

		if existErr == nil {
			// Already has a valid member doc — just delete the broken one
			fmt.Printf("  ♻ Valid member already exists for userId=%s in project=%s — removing duplicate\n",
				m.UserID.Hex(), project.ID.Hex())
			membersCol.DeleteOne(ctx, bson.M{"_id": m.ID})
			deleted++
			continue
		}

		// 4. Update the broken doc with the correct projectId
		_, updateErr := membersCol.UpdateOne(
			ctx,
			bson.M{"_id": m.ID},
			bson.M{"$set": bson.M{"projectId": project.ID}},
		)
		if updateErr != nil {
			fmt.Printf("  ✗ Failed to fix member %s: %v\n", m.ID.Hex(), updateErr)
			continue
		}

		fmt.Printf("  ✓ Fixed member userId=%s → projectId=%s (project: %s)\n",
			m.UserID.Hex(), project.ID.Hex(), project.Name)
		fixed++
	}

	fmt.Printf("\n=== Migration complete ===\n")
	fmt.Printf("  Fixed:   %d\n", fixed)
	fmt.Printf("  Deleted: %d\n", deleted)
	fmt.Printf("  Total:   %d\n", len(brokenMembers))
}
