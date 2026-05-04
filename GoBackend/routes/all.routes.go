package routes

import (
	"gobackend/controllers"
	"gobackend/middlewares"

	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.Engine) {
	r.GET("/ws", middlewares.AuthMiddleware, controllers.WebSocketHandler)
	r.POST("/internal/broadcast", controllers.BroadcastHandler)

	MemberRoutes(r)
}
