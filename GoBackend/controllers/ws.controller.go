package controllers

import (
	"encoding/json"
	"gobackend/ws"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

func WebSocketHandler(c *gin.Context) {
	projectID := c.Query("projectId")
	userID := c.GetString("userId")

	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "projectId is required"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}

	client := &ws.Client{
		ProjectID: projectID,
		UserID:    userID,
		Send:      make(chan []byte, 256),
		Conn:      conn,
	}

	ws.GlobalHub.Register(client)

	go client.WritePump()
	go client.ReadPump()
}

func BroadcastHandler(c *gin.Context) {
	var body struct {
		ProjectID string `json:"projectId"`
		Event     string `json:"event"`
		Data      any    `json:"data"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	message, _ := json.Marshal(map[string]any{
		"event": body.Event,
		"data":  body.Data,
	})

	ws.GlobalHub.Broadcast(body.ProjectID, message)
	c.JSON(http.StatusOK, gin.H{"message": "broadcasted"})
}
