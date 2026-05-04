package utils

import (
	"crypto/tls"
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
		port = "465" // Default to 465 for secure TLS (often allowed on Render free tiers)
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

	if port == "465" {
		// Port 465 requires TLS from the very start of the TCP connection
		tlsconfig := &tls.Config{
			InsecureSkipVerify: false,
			ServerName:         host,
		}

		// Force IPv4 ("tcp4") because Go's default dialer prefers IPv6, 
		// which hangs on some networks when contacting smtp.gmail.com
		conn, err := tls.Dial("tcp4", addr, tlsconfig)
		if err != nil {
			return fmt.Errorf("failed to connect to SMTP server over TLS: %v", err)
		}
		defer conn.Close()

		c, err := smtp.NewClient(conn, host)
		if err != nil {
			return fmt.Errorf("failed to create SMTP client: %v", err)
		}

		if err = c.Auth(auth); err != nil {
			return fmt.Errorf("SMTP authentication failed: %v", err)
		}

		if err = c.Mail(user); err != nil {
			return fmt.Errorf("SMTP Mail() failed: %v", err)
		}

		if err = c.Rcpt(toEmail); err != nil {
			return fmt.Errorf("SMTP Rcpt() failed: %v", err)
		}

		w, err := c.Data()
		if err != nil {
			return fmt.Errorf("SMTP Data() failed: %v", err)
		}

		_, err = w.Write(msg)
		if err != nil {
			return fmt.Errorf("failed to write email body: %v", err)
		}

		err = w.Close()
		if err != nil {
			return fmt.Errorf("failed to close email body writer: %v", err)
		}

		return c.Quit()
	}

	// Fallback to standard STARTTLS (e.g., for port 587 or 25)
	return smtp.SendMail(addr, auth, user, []string{toEmail}, msg)
}
