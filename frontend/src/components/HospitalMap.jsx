/**
 * HospitalMap.jsx
 *
 * Interactive Leaflet map that:
 *  1. Requests the user's GPS location
 *  2. Shows a "you are here" marker
 *  3. Plots every hospital with a colour-coded icon based on wait time
 *  4. Opens a popup with a mini overview + "View Details" link on click
 *  5. Draws a dashed circle showing ~5 km radius around the user
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Leaflet is loaded via CDN links we inject below — no import needed for L itself.
// We use a ref guard so the map is only initialised once.

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS  = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

// Inject Leaflet CSS + JS once, return a promise that resolves when ready
let leafletReady = null;
function ensureLeaflet() {
  if (leafletReady) return leafletReady;
  leafletReady = new Promise(resolve => {
    // CSS
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    // JS
    if (window.L) { resolve(window.L); return; }
    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.onload = () => resolve(window.L);
    document.head.appendChild(script);
  });
  return leafletReady;
}

// Haversine distance in km
function distKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// Wait-time → colour + label
function waitMeta(mins) {
  if (mins < 20)  return { color: '#0d9488', ring: '#ccfbf1', label: 'Short',    emoji: '🟢' };
  if (mins < 45)  return { color: '#f59e0b', ring: '#fef3c7', label: 'Moderate', emoji: '🟡' };
  return              { color: '#ef4444', ring: '#fee2e2', label: 'Long',     emoji: '🔴' };
}

// Build an SVG hospital pin as a Leaflet DivIcon
function makeHospitalIcon(L, mins, isNearest) {
  const { color, ring } = waitMeta(mins);
  const size = isNearest ? 46 : 38;
  const svg = `
    <svg width="${size}" height="${size+8}" viewBox="0 0 46 54" xmlns="http://www.w3.org/2000/svg">
      <filter id="ds"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".25"/></filter>
      <circle cx="23" cy="23" r="21" fill="${ring}" stroke="${color}" stroke-width="2.5" filter="url(#ds)"/>
      <circle cx="23" cy="23" r="16" fill="${color}"/>
      <!-- Hospital cross -->
      <rect x="19" y="13" width="8" height="20" rx="2" fill="white"/>
      <rect x="13" y="19" width="20" height="8" rx="2" fill="white"/>
      <!-- Pin tail -->
      <polygon points="17,40 29,40 23,52" fill="${color}"/>
      ${isNearest ? `<circle cx="23" cy="23" r="21" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="4 2" opacity=".5"/>` : ''}
    </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize:   [size, size + 8],
    iconAnchor: [size/2, size + 8],
    popupAnchor:[0, -(size + 4)]
  });
}

// You-are-here pulsing dot icon
function makeUserIcon(L) {
  return L.divIcon({
    html: `<div style="
      width:18px;height:18px;border-radius:50%;
      background:#3b82f6;border:3px solid #fff;
      box-shadow:0 0 0 4px rgba(59,130,246,.35),0 2px 8px rgba(0,0,0,.3);
      animation:userPulse 2s infinite;
    "></div>`,
    className: '',
    iconSize:   [18, 18],
    iconAnchor: [9, 9]
  });
}

export default function HospitalMap({ hospitals }) {
  const mapRef     = useRef(null);   // DOM div ref
  const leafletRef = useRef(null);   // L instance
  const mapObjRef  = useRef(null);   // Leaflet map object
  const markersRef = useRef([]);
  const navigate   = useNavigate();

  const [userPos,   setUserPos]   = useState(null);
  const [geoError,  setGeoError]  = useState('');
  const [geoLoading,setGeoLoading]= useState(false);
  const [selected,  setSelected]  = useState(null);  // hospital shown in side panel

  // ── Step 1: load Leaflet + init map ──────────────────────
  useEffect(() => {
    ensureLeaflet().then(L => {
      leafletRef.current = L;
      if (mapObjRef.current || !mapRef.current) return;

      const map = L.map(mapRef.current, {
        center: [13.0527, 80.2207],   // Chennai centre
        zoom: 12,
        zoomControl: true,
      });

      // OpenStreetMap tiles (free, no API key)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapObjRef.current = map;
    });

    return () => {
      if (mapObjRef.current) { mapObjRef.current.remove(); mapObjRef.current = null; }
    };
  }, []);

  // ── Step 2: plot hospital markers whenever data changes ───
  useEffect(() => {
    const L   = leafletRef.current;
    const map = mapObjRef.current;
    if (!L || !map || !hospitals.length) return;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Find nearest hospital if user location is known
    let nearestId = null;
    if (userPos) {
      let minDist = Infinity;
      hospitals.forEach(h => {
        const d = distKm(userPos.lat, userPos.lng, h.lat, h.lng);
        if (d < minDist) { minDist = d; nearestId = h.id; }
      });
    }

    hospitals.forEach(h => {
      const meta      = waitMeta(h.estimatedWaitMinutes);
      const isNearest = h.id === nearestId;
      const dist      = userPos ? distKm(userPos.lat, userPos.lng, h.lat, h.lng).toFixed(1) : null;
      const ahead     = Math.max(0, h.totalTokensIssued - h.currentToken);

      const marker = L.marker([h.lat, h.lng], { icon: makeHospitalIcon(L, h.estimatedWaitMinutes, isNearest) })
        .addTo(map)
        .bindPopup(`
          <div style="font-family:'DM Sans',sans-serif;min-width:220px;padding:2px">
            ${isNearest ? '<div style="background:#0d9488;color:#fff;font-size:.7rem;font-weight:700;padding:.2rem .6rem;border-radius:4px;margin-bottom:.5rem;display:inline-block">📍 NEAREST TO YOU</div>' : ''}
            <h4 style="margin:0 0 .3rem;font-size:.95rem;font-family:\'Space Grotesk\',sans-serif">${h.name}</h4>
            <p style="margin:0 0 .6rem;font-size:.75rem;color:#64748b">📍 ${h.address}</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-bottom:.65rem">
              <div style="background:#f0fdf9;border-radius:6px;padding:.4rem .5rem">
                <div style="font-size:.65rem;font-weight:700;color:#64748b;text-transform:uppercase">Wait</div>
                <div style="font-size:1.1rem;font-weight:700;color:${meta.color}">${h.estimatedWaitMinutes} min</div>
              </div>
              <div style="background:#f0fdf9;border-radius:6px;padding:.4rem .5rem">
                <div style="font-size:.65rem;font-weight:700;color:#64748b;text-transform:uppercase">Queue</div>
                <div style="font-size:1.1rem;font-weight:700;color:#0f172a">${ahead} ahead</div>
              </div>
              <div style="background:#f0fdf9;border-radius:6px;padding:.4rem .5rem">
                <div style="font-size:.65rem;font-weight:700;color:#64748b;text-transform:uppercase">ICU</div>
                <div style="font-size:1.1rem;font-weight:700;color:${h.icuBeds>0?'#22c55e':'#ef4444'}">${h.icuBeds}</div>
              </div>
              <div style="background:#f0fdf9;border-radius:6px;padding:.4rem .5rem">
                <div style="font-size:.65rem;font-weight:700;color:#64748b;text-transform:uppercase">Emr Beds</div>
                <div style="font-size:1.1rem;font-weight:700;color:${h.emergencyBeds>3?'#22c55e':h.emergencyBeds>0?'#f59e0b':'#ef4444'}">${h.emergencyBeds}</div>
              </div>
            </div>
            ${dist ? `<p style="font-size:.75rem;color:#64748b;margin-bottom:.5rem">📏 ${dist} km from your location</p>` : ''}
            <a href="/hospitals/${h.id}" 
               onclick="event.preventDefault();window.__navigateTo('/hospitals/${h.id}')"
               style="display:block;background:#0d9488;color:#fff;text-align:center;padding:.45rem;border-radius:6px;font-size:.8rem;font-weight:700;text-decoration:none">
              View Details & Book Token →
            </a>
          </div>
        `, { maxWidth: 280, className: 'hospital-popup' })
        .on('click', () => setSelected(h));

      markersRef.current.push(marker);
    });

    // Expose navigate for popup links
    window.__navigateTo = (path) => navigate(path);

  }, [hospitals, userPos, navigate]);

  // ── Step 3: add/update user location marker + circle ─────
  useEffect(() => {
    const L   = leafletRef.current;
    const map = mapObjRef.current;
    if (!L || !map || !userPos) return;

    // Remove old user markers
    if (window.__userMarker) { window.__userMarker.remove(); }
    if (window.__userCircle) { window.__userCircle.remove(); }

    window.__userMarker = L.marker([userPos.lat, userPos.lng], { icon: makeUserIcon(L), zIndexOffset: 1000 })
      .addTo(map)
      .bindPopup('<b style="font-family:Space Grotesk">📍 You are here</b>', { className: 'user-popup' });

    // 5 km radius indicator
    window.__userCircle = L.circle([userPos.lat, userPos.lng], {
      radius: 5000,
      color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.05,
      dashArray: '6 4', weight: 1.5
    }).addTo(map);

    // Fit map to show user + all hospitals
    const points = [[userPos.lat, userPos.lng], ...hospitals.map(h => [h.lat, h.lng])];
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });

  }, [userPos, hospitals]);

  // ── Geolocation handler ───────────────────────────────────
  function locateMe() {
    if (!navigator.geolocation) { setGeoError('Geolocation not supported by your browser'); return; }
    setGeoLoading(true); setGeoError('');
    navigator.geolocation.getCurrentPosition(
      pos => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoLoading(false);
      },
      err => {
        setGeoError(
          err.code === 1 ? 'Location access denied. Please allow location in your browser settings.'
          : err.code === 2 ? 'Location unavailable. Try again.'
          : 'Location request timed out.'
        );
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  // Nearest hospital (computed)
  const sortedByDist = userPos
    ? [...hospitals].sort((a,b) =>
        distKm(userPos.lat, userPos.lng, a.lat, a.lng) -
        distKm(userPos.lat, userPos.lng, b.lat, b.lng)
      )
    : hospitals;

  return (
    <div>
      {/* Inject pulse animation for user dot */}
      <style>{`
        @keyframes userPulse {
          0%,100% { box-shadow: 0 0 0 4px rgba(59,130,246,.35), 0 2px 8px rgba(0,0,0,.3); }
          50%      { box-shadow: 0 0 0 9px rgba(59,130,246,.12), 0 2px 8px rgba(0,0,0,.3); }
        }
        .hospital-popup .leaflet-popup-content-wrapper { border-radius: 12px; padding: 0; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,.18); }
        .hospital-popup .leaflet-popup-content { margin: 12px; }
        .hospital-popup .leaflet-popup-tip-container { margin-top: -1px; }
        .leaflet-control-zoom { border-radius: 8px !important; overflow: hidden; border: 1px solid var(--border) !important; }
        .leaflet-control-zoom a { font-size: 16px !important; }
      `}</style>

      {/* ── Controls bar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.75rem', marginBottom: '.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', marginBottom: '.15rem' }}>🗺️ Nearby Hospitals</h2>
          <p className="text-sm text-muted">
            {userPos ? `Showing hospitals sorted by distance from you` : 'Share your location to find the nearest hospital'}
          </p>
        </div>
        <div className="flex gap-1 items-center flex-wrap">
          {/* Legend */}
          <div className="flex gap-1 items-center" style={{ fontSize: '.75rem', color: 'var(--slate)', marginRight: '.5rem' }}>
            <span style={{ color: '#0d9488', fontWeight: 700 }}>🟢 &lt;20 min</span>
            <span style={{ color: '#f59e0b', fontWeight: 700 }}>🟡 20-45</span>
            <span style={{ color: '#ef4444', fontWeight: 700 }}>🔴 45+</span>
          </div>
          <button
            className={`btn ${userPos ? 'btn-ghost' : 'btn-primary'} btn-sm`}
            onClick={locateMe}
            disabled={geoLoading}
          >
            {geoLoading ? '📡 Locating…' : userPos ? '📍 Re-locate me' : '📍 Use my location'}
          </button>
        </div>
      </div>

      {geoError && (
        <div className="alert alert-warning mb-2" style={{ fontSize: '.82rem' }}>⚠️ {geoError}</div>
      )}

      {/* ── Map + side panel ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 280px', gap: '1rem', alignItems: 'start' }}>

        {/* Map */}
        <div
          ref={mapRef}
          style={{
            height: '480px', borderRadius: '14px', overflow: 'hidden',
            border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)'
          }}
        />

        {/* Side panel: sorted hospital list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem', maxHeight: '480px', overflowY: 'auto' }}>
          {sortedByDist.map((h, i) => {
            const meta = waitMeta(h.estimatedWaitMinutes);
            const dist = userPos ? distKm(userPos.lat, userPos.lng, h.lat, h.lng).toFixed(1) : null;
            const isSelected = selected?.id === h.id;

            return (
              <div
                key={h.id}
                onClick={() => {
                  setSelected(h);
                  // Pan map to hospital
                  if (mapObjRef.current) {
                    mapObjRef.current.setView([h.lat, h.lng], 14, { animate: true });
                    // Open its popup
                    const marker = markersRef.current[hospitals.findIndex(x => x.id === h.id)];
                    if (marker) setTimeout(() => marker.openPopup(), 300);
                  }
                }}
                style={{
                  background: isSelected ? 'var(--teal-pale)' : 'var(--card)',
                  border: `1.5px solid ${isSelected ? 'var(--teal)' : 'var(--border)'}`,
                  borderRadius: '10px', padding: '.7rem .9rem', cursor: 'pointer',
                  transition: 'all .18s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.4rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem', marginBottom: '.2rem' }}>
                      {i === 0 && userPos && (
                        <span style={{ background: 'var(--teal)', color: '#fff', fontSize: '.6rem', fontWeight: 700, padding: '.1rem .4rem', borderRadius: '4px', whiteSpace: 'nowrap' }}>NEAREST</span>
                      )}
                    </div>
                    <p style={{ fontWeight: 700, fontSize: '.82rem', marginBottom: '.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</p>
                    {dist && <p style={{ fontSize: '.7rem', color: 'var(--slate)' }}>📏 {dist} km away</p>}
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <p style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '1rem', color: meta.color }}>{h.estimatedWaitMinutes}m</p>
                    <p style={{ fontSize: '.65rem', color: meta.color, fontWeight: 600 }}>{meta.label}</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.3rem', marginTop: '.5rem' }}>
                  {[
                    ['🛏 ICU', h.icuBeds, h.icuBeds > 0],
                    ['🚑 Amb', h.availableAmbulances, h.availableAmbulances > 0],
                  ].map(([label, val, ok]) => (
                    <div key={label} style={{ background: ok ? 'var(--green-pale)' : 'var(--red-pale)', borderRadius: '5px', padding: '.25rem .4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '.65rem', color: 'var(--slate)' }}>{label}</span>
                      <span style={{ fontSize: '.75rem', fontWeight: 700, color: ok ? '#15803d' : '#b91c1c' }}>{val}</span>
                    </div>
                  ))}
                </div>

                <button
                  className="btn btn-outline btn-sm w-full"
                  style={{ marginTop: '.5rem', fontSize: '.75rem' }}
                  onClick={e => { e.stopPropagation(); navigate(`/hospitals/${h.id}`); }}
                >
                  Book Token →
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile: collapse side panel below map */}
      <style>{`
        @media (max-width: 700px) {
          .map-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
