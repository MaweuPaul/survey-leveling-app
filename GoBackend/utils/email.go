package utils

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
)

// SendInviteEmail sends a project invite link via Brevo HTTP API to bypass Render SMTP blocks.
func SendInviteEmail(toEmail, inviteLink, inviterCompany string) error {
	apiKey := os.Getenv("BREVO_API_KEY")
	if apiKey == "" {
		return fmt.Errorf("BREVO_API_KEY must be set in .env")
	}

	fromEmail := os.Getenv("EMAIL_FROM")
	if fromEmail == "" {
		fromEmail = os.Getenv("EMAIL_USER") // Fallback to your main email if not explicitly set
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

	// Construct Brevo API payload
	payload := map[string]interface{}{
		"sender": map[string]string{
			"name":  appName,
			"email": fromEmail,
		},
		"to": []map[string]string{
			{"email": toEmail},
		},
		"subject":     subject,
		"htmlContent": htmlBody,
	}

	jsonData, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal Brevo payload: %v", err)
	}

	req, err := http.NewRequest("POST", "https://api.brevo.com/v3/smtp/email", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to create Brevo request: %v", err)
	}

	req.Header.Set("Accept", "application/json")
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("api-key", apiKey)

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send request to Brevo API: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		bodyBytes, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("Brevo API returned error (%d): %s", resp.StatusCode, string(bodyBytes))
	}

	return nil
}
