// Package feedback stores help and feedback messages and feature ratings sent
// from Settings, and lists a user's own back to them. The
// author is always the verified caller; nothing about the request itself
// (headers, IP address, logs, tokens, email) is kept.
package feedback

import (
	"errors"
	"strings"
	"unicode/utf8"
)

const (
	maxMessage = 2000 // characters, after trimming
	maxField   = 64   // characters, app_version and device_model

	kindMessage       = "message"
	kindFeatureRating = "feature_rating"
)

var categories = map[string]bool{"bug": true, "idea": true, "account": true, "other": true}

// featureKeys are the features a user can rate: FEATURE_KEYS and
// AFTER_PURCHASE_FEATURE_KEYS in src/lib/feedback/features.ts. A test checks the
// app's keys are all accepted here.
var featureKeys = map[string]bool{
	"food_logging": true, "barcode_scan": true, "photo_scan": true, "ai_insights": true,
	"gym_session": true, "workout_templates": true, "goals": true, "streaks": true,
	"export": true, "notifications": true, "healthkit": true, "paywall": true, "trial": true,
}

// Request is the POST /api/feedback body. Kind is message (the default:
// category and message) or feature_rating (feature, rating and an optional note).
type Request struct {
	Kind        string  `json:"kind"`
	Feature     string  `json:"feature"`
	Rating      string  `json:"rating"`
	Note        string  `json:"note"`
	Category    string  `json:"category"`
	Message     string  `json:"message"`
	AppVersion  *string `json:"app_version"`
	DeviceModel *string `json:"device_model"`
}

// Feedback is one validated message or rating, ready for storage. A nil or empty
// field was not sent and is stored as null. Message holds a rating's note.
type Feedback struct {
	Kind        string
	Feature     string
	Rating      string
	Category    string
	Message     string
	AppVersion  *string
	DeviceModel *string
}

// Validate checks the request and returns the trimmed feedback ready to store.
func (r Request) Validate() (Feedback, error) {
	f, err := r.content()
	if err != nil {
		return Feedback{}, err
	}
	if f.AppVersion, err = optional(r.AppVersion, "app_version"); err != nil {
		return Feedback{}, err
	}
	if f.DeviceModel, err = optional(r.DeviceModel, "device_model"); err != nil {
		return Feedback{}, err
	}
	return f, nil
}

// content checks the fields that belong to the request's kind.
func (r Request) content() (Feedback, error) {
	switch r.Kind {
	case "", kindMessage:
		if !categories[r.Category] {
			return Feedback{}, errors.New("category must be one of bug, idea, account, other")
		}
		msg := strings.TrimSpace(r.Message)
		if n := utf8.RuneCountInString(msg); n == 0 || n > maxMessage {
			return Feedback{}, errors.New("message must be 1 to 2000 characters")
		}
		return Feedback{Kind: kindMessage, Category: r.Category, Message: msg}, nil
	case kindFeatureRating:
		if !featureKeys[r.Feature] {
			return Feedback{}, errors.New("feature must be a known feature key")
		}
		if r.Rating != "up" && r.Rating != "down" {
			return Feedback{}, errors.New("rating must be up or down")
		}
		note := strings.TrimSpace(r.Note)
		if utf8.RuneCountInString(note) > maxMessage {
			return Feedback{}, errors.New("note must be at most 2000 characters")
		}
		return Feedback{Kind: kindFeatureRating, Feature: r.Feature, Rating: r.Rating, Message: note}, nil
	}
	return Feedback{}, errors.New("kind must be message or feature_rating")
}

// optional trims a field; absent or blank becomes nil, over maxField is an error.
func optional(v *string, name string) (*string, error) {
	if v == nil {
		return nil, nil
	}
	s := strings.TrimSpace(*v)
	if s == "" {
		return nil, nil
	}
	if utf8.RuneCountInString(s) > maxField {
		return nil, errors.New(name + " must be at most 64 characters")
	}
	return &s, nil
}
