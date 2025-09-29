"use client";

import { Button, Card, CardContent, Typography, Autocomplete,TextField} from "@mui/material";
import { useRouter } from "next/navigation";
import { useState } from "react";
const sampleAirports: { [key: string]: [number, number] } = {
  YYZ: [43.6777, -79.6248],
  NRT: [35.7732, 140.3874],
  JFK: [40.6413, -73.7781],
  LHR: [51.4700, -0.4543],
};
export default function HomePage() {
  const [toCode, setToCode] = useState<string | null>(null);
  const [FromCode, setFromCode] = useState<string | null>(null);
  const router = useRouter();
  function startFlight(){
    router.push(`/flight?toCode=${encodeURIComponent(toCode)}&fromCode=${encodeURIComponent(FromCode)}`);
  }
  return (
    <main style={{ display: "flex", justifyContent: "center", marginTop: "4rem" }}>
      <Card sx={{ width: 400 }}>
        <CardContent>
          <Typography variant="h5">FocusFlight Ticket</Typography>
          <Typography color="text.secondary">YYZ → NRT</Typography>
          <Typography variant="body2" sx={{ mt: 2 }}>
            Seat: 12A
          </Typography>
          <Button variant="contained" onClick={startFlight} sx={{ mt: 2 }}>
            Launch Flight
          </Button>
          <Autocomplete
            fullWidth
            options={Object.keys(sampleAirports)} // ["YYZ", "NRT", ...]
            value={toCode}
            onChange={(event, newValue) => setToCode(newValue)}
            renderInput={(params) => (
              <TextField {...params} label="To" variant="outlined" />
            )}
          />
          <Autocomplete
            fullWidth
            options={Object.keys(sampleAirports)} // ["YYZ", "NRT", ...]
            value={FromCode}
            onChange={(event, newValue) => setFromCode(newValue)}
            renderInput={(params) => (
              <TextField {...params} label="From" variant="outlined" />
            )}
          />
        </CardContent>
      </Card>
    </main>
  );
}
