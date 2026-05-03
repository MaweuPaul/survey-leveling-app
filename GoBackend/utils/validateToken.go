package utils

import (
	"fmt"
	"os"

	"github.com/golang-jwt/jwt/v5"
)

// ValidateToken parses and validates a JWT token string.
// Parameters:
//   - tokenString: the JWT token string to validate
//
// Returns:
//   - jwt.MapClaims: the decoded claims if token is valid
//   - error: if token is invalid, expired or parsing fails

func ValidateToken(tokenString string) (jwt.MapClaims, error) {
	if tokenString == "" {

		return jwt.MapClaims{}, fmt.Errorf("Token is required")
	}
	secret := os.Getenv("JWT_ACCESS_SECRET")
	token, err := jwt.ParseWithClaims(tokenString, jwt.MapClaims{}, func(token *jwt.Token) (any, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(secret), nil
	})
	if err != nil {
		return jwt.MapClaims{}, err
	}
	if !token.Valid {
		return jwt.MapClaims{}, fmt.Errorf("invalid token")
	}
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return jwt.MapClaims{}, fmt.Errorf("invalid token claims")
	}
	return claims, nil
}
