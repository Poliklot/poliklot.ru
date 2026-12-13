package handlers

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"zgo.at/goatcounter/v2"
	"zgo.at/goatcounter/v2/gctest"
	"zgo.at/zdb"
)

func TestPoliklotRussianSettings(t *testing.T) {
	for _, page := range []struct {
		path   string
		want   []string
		absent []string
	}{
		{"/settings/main", []string{
			`lang="ru-RU"`, "Ваши просмотры", `href="/#analytics-off"`, `href="/#analytics-on"`,
			"Отключить учёт в этом браузере", "Включить учёт в этом браузере",
			"Импорт и экспорт", "Управление просмотрами", "Справка",
			"Срок хранения данных в днях", "Отдельные просмотры", "Разрешить размещение счётчика",
			`name="csrf"`, `name="settings.ignore_ips"`, `name="settings.collect[]"`,
		}, []string{"#toggle-goatcounter", "Data retention", "Individual pageviews", "Help", "the documentation"}},
		{"/settings/export", []string{"Недавних экспортов нет.", "Импорт и экспорт"}, []string{"No recent exports", "Import/Export"}},
		{"/settings/purge", []string{"Управление просмотрами"}, []string{"Manage pageviews"}},
		{"/user/pref", []string{"Тёмная", "Как в системе", "Кратко", "Тонкий пробел"}, []string{"Short text", "Thin space"}},
		{"/", []string{"Данных пока нет", "Справка"}, []string{"No data received", ">Help<"}},
	} {
		runTest(t, handlerTest{
			name:     page.path,
			router:   newBackend,
			path:     page.path,
			auth:     true,
			serve:    true,
			wantCode: 200,
			setup: func(ctx context.Context, t *testing.T) {
				u := User(ctx)
				u.Settings.Language = "ru-RU"
				if err := u.Update(ctx, false); err != nil {
					t.Fatal(err)
				}
				// The links must not depend on the optional website-domain field.
				if Site(ctx).LinkDomain != "" {
					t.Fatal("expected empty LinkDomain fixture")
				}
			},
		}, func(t *testing.T, rr *httptest.ResponseRecorder, r *http.Request) {
			body := rr.Body.String()
			for _, want := range page.want {
				if !strings.Contains(body, want) {
					t.Errorf("missing %q", want)
				}
			}
			for _, absent := range page.absent {
				if strings.Contains(body, absent) {
					t.Errorf("unexpected %q", absent)
				}
			}
			if page.path == "/settings/main" {
				for _, href := range []string{`href="/#analytics-off"`, `href="/#analytics-on"`} {
					if strings.Count(body, href) != 1 {
						t.Errorf("expected exactly one %s", href)
					}
				}
			}
		})
	}
}

func TestPoliklotSettingsRemainPrivate(t *testing.T) {
	runTest(t, handlerTest{
		router:   newBackend,
		path:     "/settings/main",
		serve:    true,
		wantCode: http.StatusSeeOther,
	}, func(t *testing.T, rr *httptest.ResponseRecorder, r *http.Request) {
		if strings.Contains(rr.Body.String(), "section-browser-tracking") {
			t.Fatal("settings leaked to anonymous visitor")
		}
	})
}

func TestPoliklotSettingsUnderAnalytics(t *testing.T) {
	ctx := gctest.DB(t)
	goatcounter.Config(ctx).BasePath = "/analytics"
	u := User(ctx)
	u.Settings.Language = "ru-RU"
	u.Access["all"] = goatcounter.AccessSuperuser
	if err := u.Update(ctx, false); err != nil {
		t.Fatal(err)
	}
	router := NewBackend(zdb.MustGetDB(ctx), nil, true, true, "example.com", "/analytics", 10, 0, NewRatelimits())
	for _, path := range []string{"/analytics/settings/main", "/analytics/settings/server"} {
		r, rr := newTest(ctx, "GET", path, nil)
		login(t, r)
		router.ServeHTTP(rr, r)
		if rr.Code != http.StatusOK {
			t.Fatalf("%s: status %d", path, rr.Code)
		}
		body := rr.Body.String()
		if !strings.Contains(body, "Управление сервером") {
			t.Fatal("missing translated server navigation")
		}
		if path == "/analytics/settings/main" {
			for _, want := range []string{`action="/analytics/settings/main"`, `href="/#analytics-off"`, `href="/#analytics-on"`} {
				if !strings.Contains(body, want) {
					t.Errorf("missing %s", want)
				}
			}
		} else if !strings.Contains(body, "Фоновые задачи") || strings.Contains(body, "Server management") {
			t.Fatal("server settings not translated")
		}
	}
}

func TestPoliklotRussianServerLabels(t *testing.T) {
	// Server-management strings previously bypassed the translation catalogue.
	for key, want := range map[string]string{
		"poliklot/server": "Управление сервером",
		"poliklot/tasks":  "Фоновые задачи",
	} {
		if got := goatcounter.Bundle.Locale("ru-RU").T(key); got != want {
			t.Errorf("%s: got %q, want %q", key, got, want)
		}
	}
}
