package routes

import (
	"gobackend/controllers"
	"gobackend/middlewares"

	"github.com/gin-gonic/gin"
)

func MemberRoutes(r *gin.Engine) {
	members := r.Group("/projects/:projectId/members")
	members.Use(middlewares.AuthMiddleware)
	members.POST("", middlewares.ProjectMemberMiddleware, middlewares.RequireRole("owner"), controllers.CreateMember)
	members.GET("", middlewares.ProjectMemberMiddleware, controllers.GetProjectMembers)
	members.GET("/search", middlewares.ProjectMemberMiddleware, controllers.SearchMembers)
	members.POST("/invite", middlewares.ProjectMemberMiddleware, middlewares.RequireRole("owner"), controllers.InviteMember)
	members.PUT("/:userId", middlewares.ProjectMemberMiddleware, middlewares.RequireRole("owner"), controllers.UpdateMember)
	members.DELETE("/:userId", middlewares.ProjectMemberMiddleware, middlewares.RequireRole("owner"), controllers.RemoveMember)

	// Internal endpoint — called by Node.js after user registration, no auth cookie needed
	r.POST("/members/accept-invite", controllers.AcceptInvite)
}
