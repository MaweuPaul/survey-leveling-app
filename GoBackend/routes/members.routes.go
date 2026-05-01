package routes

import (
	"gobackend/controllers"
	"gobackend/middlewares"

	"github.com/gin-gonic/gin"
)

func MemberRoutes(r *gin.Engine) {
	members := r.Group("/projects/:projectId/members")
	members.Use(middlewares.AuthMiddleware)
	{
		members.POST("", controllers.CreateMember)
		members.GET("", controllers.GetProjectMembers)
		members.PUT("/:userId", controllers.UpdateMember)
		members.DELETE("/:userId", controllers.RemoveMember)
	}
}
