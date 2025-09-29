"use client";

import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import * as turf from "@turf/turf";
import type { Feature, LineString } from "geojson";
import { Fab } from "@mui/material";
import { Navigation } from "@mui/icons-material";
import { useSearchParams } from "next/navigation";
const sampleAirports: { [key: string]: [number, number] } = {
  YYZ: [43.6777, -79.6248],
  NRT: [35.7732, 140.3874],
  JFK: [40.6413, -73.7781],
  LHR: [51.4700, -0.4543],
};

// Helper: split a coordinate array into continuous segments
// whenever there's a big jump in longitude (crossing the dateline).
function splitOnDateline(coords: number[][]): [number, number][][] {
  const segments: [number, number][][] = [];
  let current: [number, number][] = [];

  for (let i = 0; i < coords.length; i++) {

    const [lon, lat] = coords[i];

    if (i > 0) {
      const [prevLon] = coords[i - 1];
      if (Math.abs(lon - prevLon) > 180) {
        // Break here
        segments.push(current);
        current = [];
      }
    }

    current.push([lat, lon]);
  }

  if (current.length > 0) segments.push(current);
  return segments;
}

function PlaneTracker({ from, to }: { from: [number, number]; to: [number, number] }) {
  const map = useMap();

  // convert to turf points (lon, lat order)
  const fromTurf = turf.point([from[1], from[0]]);
  const toTurf = turf.point([to[1], to[0]]);
  const rawRoute = turf.greatCircle(fromTurf, toTurf, { npoints: 200 });

  const speed = 900; // km/h
  const dt = 0.2/ 3600; // 0.2s per tick in hours
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed((t) => t + dt);
    }, 200);
    return () => clearInterval(interval);
  }, []);

  // -----------------------
  // Compute distance + plane
  // -----------------------
  let plane: [number, number] = from;
  let polylines: [number, number][][] = [];

  if (rawRoute.geometry.type === "LineString") {
    const route = rawRoute as Feature<LineString>;
    const distance = turf.length(route, { units: "kilometers" });
    const distTravelled = Math.min(elapsed * speed, distance);
    const current = turf.along(route, distTravelled, { units: "kilometers" });
    if (current) {
      plane = [current.geometry.coordinates[1], current.geometry.coordinates[0]];
    }
    polylines.push(
      splitOnDateline(route.geometry.coordinates) // handle jumps just in case
    );
  } else if (rawRoute.geometry.type === "MultiLineString") {
    // Split into turf segments
    const segments = rawRoute.geometry.coordinates.map((coords) =>
      turf.lineString(coords)
    );

    // Get total distance across all segments
    const lengths = segments.map((seg) =>
      turf.length(seg, { units: "kilometers" })
    );
    const totalDistance = lengths.reduce((a, b) => a + b, 0);

    let d = Math.min(elapsed * speed, totalDistance);

    // Walk through segments until we find the right one
    for (let i = 0; i < segments.length; i++) {
      if (d <= lengths[i]) {
        const current = turf.along(segments[i], d, { units: "kilometers" });
        if (current) {
          plane = [current.geometry.coordinates[1], current.geometry.coordinates[0]];
        }
        break;
      }
      d -= lengths[i];
    }

    // Collect all segments and split them on dateline
    polylines = rawRoute.geometry.coordinates.flatMap((segment) =>
      splitOnDateline(segment)
    );
  }

  // -----------------------
  // Center map on plane
  // -----------------------
  const [followPlane, setFollowPlane] = useState(true);

  useEffect(() => {
    if (followPlane) {
      map.setView(plane, 5);
    }
  }, [plane, map, followPlane]);

  // -----------------------
  // Render
  // -----------------------
  return (
    <>
      {polylines.map((line, idx) => (
        <Polyline
          key={idx}
          positions={line}
          pathOptions={{ color: "cyan", weight: 4 }}
        />
      ))}
      <Marker position={from} />
      <Marker position={to} />
      <Marker position={plane} />
      <Fab
        variant="extended"
        sx={{ position: "fixed", bottom: 16, right: 16 }}
        onClick={() => setFollowPlane((prev) => !prev)}
      >
        <Navigation sx={{ mr: 1 }} />
        {followPlane ? "Unlock" : "Follow"}
      </Fab>
    </>
  );
}

export default function FlightPage() {
  // const from: [number, number] = [43.6777, -79.6248]; // YYZ
  // const to: [number, number] = [35.7732, 140.3874]; // NRT
  const searchParams = useSearchParams();
  const toCode = searchParams.get("toCode") as string;
  const FromCode = searchParams.get("fromCode") as string;
  const from: [number,number] = sampleAirports[FromCode] ?? "NRT";
  const to: [number, number] = sampleAirports[toCode] ?? "YYZ";
  

  return (
    <div style={{ height: "100vh", width: "100%" }}>
      <MapContainer center={from} zoom={3} style={{ height: "100%", width: "100%" }}>
        {/* Dark style tiles */}
        <TileLayer
          url="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png"
          attribution="&copy; Stadia Maps, &copy; OpenMapTiles &copy; OpenStreetMap contributors"
        />
        <PlaneTracker from={from} to={to} />
      </MapContainer>
    </div>
  );
}
