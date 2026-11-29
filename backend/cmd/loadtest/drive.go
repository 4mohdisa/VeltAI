package main

import (
	"fmt"
	"io"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"
)

// route is one measured request. Budgets are p95 at 50 concurrent users.
type route struct {
	name   string
	method string
	path   string // {date} is today
	body   string // {date} is today, {food} one of foods
	budget time.Duration
}

var routes = []route{
	{"GET /api/food/summary (one day)", "GET", "/api/food/summary?date={date}", "", 100 * time.Millisecond},
	{"GET /api/food/logs (one day)", "GET", "/api/food/logs?date={date}", "", 100 * time.Millisecond},
	{"POST /api/food/logs", "POST", "/api/food/logs",
		`{"date":"{date}","meal_type":"snack","food_name":"{food}","calories":95,"protein":0.5,"carbs":25,"fat":0.3,"fibre":4,"source":"manual","quantity":1,"unit":"serving"}`,
		150 * time.Millisecond},
	{"GET /api/gym/sessions?limit=200", "GET", "/api/gym/sessions?limit=200", "", 200 * time.Millisecond},
	{"GET /api/goals", "GET", "/api/goals", "", 100 * time.Millisecond},
	{"GET /api/feedback", "GET", "/api/feedback", "", 100 * time.Millisecond},
}

// foods are names the seed users already log, as repeat foods are in real use.
var foods = []string{"Protein shake", "Porridge with blueberries", "Tuna sandwich", "Salmon, rice and broccoli"}

// result holds the sorted latencies per route and the failed requests.
type result struct {
	times  [][]time.Duration
	failed []int
	took   time.Duration
}

// drive runs every user at once. Each user calls all routes in order, rounds
// times, starting at a different route so the mix stays even.
func drive(s *server, ids []string, rounds int) (*result, error) {
	tokens := make([]string, len(ids))
	for i, id := range ids {
		tok, err := s.token(id)
		if err != nil {
			return nil, err
		}
		tokens[i] = tok
	}
	client := &http.Client{Timeout: 30 * time.Second, Transport: &http.Transport{MaxIdleConnsPerHost: len(ids)}}
	defer client.CloseIdleConnections()

	res := &result{times: make([][]time.Duration, len(routes)), failed: make([]int, len(routes))}
	start := time.Now()
	today := start.UTC().Format("2006-01-02")
	var mu sync.Mutex
	var wg sync.WaitGroup
	for u, token := range tokens {
		wg.Go(func() {
			for n := range rounds * len(routes) {
				i := (u + n) % len(routes)
				key := fmt.Sprintf("%s%d-%d-%d", idempotencyPrefix, start.UnixNano(), u, n)
				fill := strings.NewReplacer("{date}", today, "{food}", foods[n/len(routes)%len(foods)])
				took, err := send(client, s.url, routes[i], fill, token, key)
				mu.Lock()
				res.times[i] = append(res.times[i], took)
				if err != nil {
					res.failed[i]++
				}
				mu.Unlock()
			}
		})
	}
	wg.Wait()
	res.took = time.Since(start)
	for _, t := range res.times {
		slices.Sort(t)
	}
	return res, nil
}

// send times one request, body read included.
func send(client *http.Client, base string, r route, fill *strings.Replacer, token, key string) (time.Duration, error) {
	req, err := http.NewRequest(r.method, base+fill.Replace(r.path), strings.NewReader(fill.Replace(r.body)))
	if err != nil {
		return 0, err
	}
	req.Header.Set("Authorization", "Bearer "+token)
	if r.method == http.MethodPost {
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Idempotency-Key", key)
	}
	start := time.Now()
	resp, err := client.Do(req)
	if err != nil {
		return time.Since(start), err
	}
	defer resp.Body.Close()
	_, err = io.Copy(io.Discard, resp.Body)
	took := time.Since(start)
	if err == nil && resp.StatusCode/100 != 2 {
		err = fmt.Errorf("%s: status %d", r.name, resp.StatusCode)
	}
	return took, err
}

// percentile is the nearest-rank p-th percentile of sorted, 0 when empty.
func percentile(sorted []time.Duration, p int) time.Duration {
	if len(sorted) == 0 {
		return 0
	}
	return sorted[max((len(sorted)*p+99)/100, 1)-1]
}

func ms(d time.Duration) string { return fmt.Sprintf("%.1f ms", float64(d.Microseconds())/1000) }

// print writes the per-route table and returns the number of failed requests.
func (r *result) print(w io.Writer) int {
	total, failed := 0, 0
	fmt.Fprintln(w, "| Route | Requests | Failed | p50 | p95 | p99 | p95 budget | Met |")
	fmt.Fprintln(w, "|---|---|---|---|---|---|---|---|")
	for i, rt := range routes {
		t := r.times[i]
		p95, met := percentile(t, 95), "yes"
		if p95 > rt.budget {
			met = "no"
		}
		fmt.Fprintf(w, "| %s | %d | %d | %s | %s | %s | %s | %s |\n",
			rt.name, len(t), r.failed[i], ms(percentile(t, 50)), ms(p95), ms(percentile(t, 99)), ms(rt.budget), met)
		total += len(t)
		failed += r.failed[i]
	}
	fmt.Fprintf(w, "\n%d requests in %.1f s, %.0f requests a second\n", total, r.took.Seconds(), float64(total)/r.took.Seconds())
	return failed
}
