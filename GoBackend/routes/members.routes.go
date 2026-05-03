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
		members.GET("/search", controllers.SearchMembers)
		members.POST("/invite", controllers.InviteMember)
	}

	// Internal endpoint — called by Node.js after user registration, no auth cookie needed
	r.POST("/members/accept-invite", controllers.AcceptInvite)
}

