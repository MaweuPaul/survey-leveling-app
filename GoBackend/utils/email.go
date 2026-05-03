package utils

import (
	"fmt"
	"net/smtp"
	"os"
)

// SendInviteEmail sends a project invite link via Gmail SMTP.
func SendInviteEmail(toEmail, inviteLink, inviterCompany string) error {
	host := os.Getenv("SMTP_HOST")
	if host == "" {
		host = "smtp.gmail.com"
	}
	port := os.Getenv("SMTP_PORT")
	if port == "" {
		port = "587"
	}
	user := os.Getenv("EMAIL_USER")
	pass := os.Getenv("EMAIL_PASSWORD")

	if user == "" || pass == "" {
		return fmt.Errorf("EMAIL_USER and EMAIL_PASSWORD must be set in .env")
	}

	from := os.Getenv("EMAIL_FROM")
	if from == "" {
		from = user
	}

	appName := os.Getenv("APP_NAME")
	if appName == "" {
		appName = "Survey Leveling App"
	}

	subject := fmt.Sprintf("You've been invited to join %s on %s", inviterCompany, appName)
	htmlBody := fmt.Sprintf(`
<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #333;">
  <h2 style="color: #f59e0b;">You have been invited!</h2>
  <p>You have been invited to collaborate on a project at <strong>%s</strong>.</p>
  <p>Click the button below to create your account and join the project:</p>
  <a href="%s" style="display:inline-block;background:#f59e0b;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin:16px 0;">
    Accept Invitation
  </a>
  <p style="color:#777;font-size:13px;">This invite link expires in 48 hours. If you did not expect this invitation, you can safely ignore this email.</p>
  <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">
  <p style="color:#aaa;font-size:12px;">— %s</p>
</body>
</html>
`, inviterCompany, inviteLink, appName)

	msg := []byte(fmt.Sprintf(
		"From: %s\r\nTo: %s\r\nSubject: %s\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s",
		from, toEmail, subject, htmlBody,
	))

	auth := smtp.PlainAuth("", user, pass, host)
	addr := fmt.Sprintf("%s:%s", host, port)
	return smtp.SendMail(addr, auth, user, []string{toEmail}, msg)
}
