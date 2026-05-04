package ws

import (
	"encoding/json"
	"sync"
)

type Hub struct {
	projects map[string]map[*Client]bool
	mu       sync.RWMutex
}

var GlobalHub = &Hub{
	projects: make(map[string]map[*Client]bool),
}

func (h *Hub) Register(client *Client) {
	h.mu.Lock()
	if h.projects[client.ProjectID] == nil {
		h.projects[client.ProjectID] = make(map[*Client]bool)
	}
	h.projects[client.ProjectID][client] = true
	h.mu.Unlock()

	// Notify other users in the room
	payload, _ := json.Marshal(map[string]interface{}{
		"event": "user.joined",
		"data": map[string]string{
			"userId": client.UserID,
		},
	})
	h.Broadcast(client.ProjectID, payload)
}

func (h *Hub) Unregister(client *Client) {
	h.mu.Lock()
	if clients, ok := h.projects[client.ProjectID]; ok {
		delete(clients, client)
		close(client.Send)
		if len(clients) == 0 {
			delete(h.projects, client.ProjectID)
		}
	}
	h.mu.Unlock()

	// Notify other users in the room
	payload, _ := json.Marshal(map[string]interface{}{
		"event": "user.left",
		"data": map[string]string{
			"userId": client.UserID,
		},
	})
	h.Broadcast(client.ProjectID, payload)
}

func (h *Hub) Broadcast(projectID string, message []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	for client := range h.projects[projectID] {
		client.Send <- message
	}
}
