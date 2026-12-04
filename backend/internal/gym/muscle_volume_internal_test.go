package gym

import (
	"math"
	"testing"
)

func TestComputeMuscleVolumeUnits(t *testing.T) {
	row := func(weight float64, unit *string) VolumeRow {
		return VolumeRow{MusclePrimary: "chest", Sets: ptrTo(3), Reps: ptrTo(10), Weight: &weight, WeightUnit: unit}
	}
	cases := []struct {
		name string
		rows []VolumeRow
		want float64
	}{
		{"mixed kg and lb sum in kg", []VolumeRow{row(60, ptrTo("kg")), row(100, ptrTo("lb"))}, 1800 + 3000*0.45359237},
		{"kg only is unchanged", []VolumeRow{row(60, ptrTo("kg")), row(40, ptrTo("kg"))}, 3000},
		{"null unit is kg", []VolumeRow{row(60, nil)}, 1800},
		{"unknown unit is summed as stored", []VolumeRow{row(60, ptrTo("stone"))}, 1800},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := ComputeMuscleVolume(c.rows)["chest"]; math.Abs(got-c.want) > 1e-9 {
				t.Errorf("chest volume = %v, want %v", got, c.want)
			}
		})
	}
}
