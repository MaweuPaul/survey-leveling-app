package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type InviteToken struct {
	ID        primitive.ObjectID `json:"id" bson:"_id,omitempty"`
	Token     string             `json:"token" bson:"token"`
	ProjectID primitive.ObjectID `json:"projectId" bson:"projectId"`
	Email     string             `json:"email" bson:"email"`
	Role      string             `json:"role" bson:"role"`
	Company   string             `json:"company" bson:"company"`
	Used      bool               `json:"used" bson:"used"`
	ExpiresAt time.Time          `json:"expiresAt" bson:"expiresAt"`
	CreatedAt time.Time          `json:"createdAt" bson:"createdAt"`
}
