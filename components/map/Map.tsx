'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { Observation } from '@/types';
import { getIconForTaxon } from '@/lib/sources/inaturalist';
import { COLOR_MAP, CLUSTER_CONFIG } from '@/lib/constants';
import { observationHref } from '@/lib/config';
import { buildPopupContent } from './popup';

export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

/** A requested view. Pass a new object to move the map (even to the same place). */
export interface MapView {
  center: [number, number];
  zoom: number;
}

interface MapProps {
  view: MapView;
  observations: Observation[];
  onObservationClick?: (observation: Observation) => void;
  onMoveEnd?: (center: [number, number], zoom: number) => void;
}

export function Map({ view, observations, onObservationClick, onMoveEnd }: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markerClusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // Keep the latest callbacks/view in refs so the map is only created once.
  const onMoveEndRef = useRef(onMoveEnd);
  const onClickRef = useRef(onObservationClick);
  const initialView = useRef(view);
  onMoveEndRef.current = onMoveEnd;
  onClickRef.current = onObservationClick;

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: initialView.current.center,
      zoom: initialView.current.zoom,
      zoomControl: false,
    });
    // Top-right, below the page header and location button (see globals.css).
    L.control.zoom({ position: 'topright' }).addTo(map);

    L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 }).addTo(map);

    const markerCluster = L.markerClusterGroup({
      ...CLUSTER_CONFIG,
      chunkedLoading: true,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        const size = count > 50 ? 'large' : count > 10 ? 'medium' : 'small';
        const px = size === 'large' ? 50 : size === 'medium' ? 40 : 30;
        const div = document.createElement('div');
        div.className = `marker-cluster marker-cluster-${size}`;
        div.textContent = String(count);
        return L.divIcon({ html: div, className: '', iconSize: L.point(px, px) });
      },
    });
    map.addLayer(markerCluster);

    map.on('moveend', () => {
      const c = map.getCenter();
      onMoveEndRef.current?.([c.lat, c.lng], map.getZoom());
    });

    mapRef.current = map;
    markerClusterRef.current = markerCluster;

    return () => {
      map.remove();
      mapRef.current = null;
      markerClusterRef.current = null;
    };
  }, []);

  // Apply requested views (skip the initial one, already applied).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || view === initialView.current) return;
    map.setView(view.center, view.zoom);
  }, [view]);

  // Update markers
  useEffect(() => {
    const cluster = markerClusterRef.current;
    if (!cluster) return;
    cluster.clearLayers();

    const markers = observations.map((obs) => {
      const color = COLOR_MAP[obs.taxonClass || 'default'] || COLOR_MAP.default;
      const iconEl = document.createElement('div');
      iconEl.className = 'wildlife-marker';
      iconEl.style.color = color;
      iconEl.textContent = getIconForTaxon(obs.taxonClass);

      const marker = L.marker([obs.latitude, obs.longitude], {
        icon: L.divIcon({ html: iconEl, className: '', iconSize: L.point(32, 32), iconAnchor: L.point(16, 16) }),
        title: obs.commonName,
        alt: obs.commonName,
      });
      marker.bindPopup(() => buildPopupContent(obs, observationHref(obs.externalId)), {
        maxWidth: 260,
      });
      marker.on('click', () => onClickRef.current?.(obs));
      return marker;
    });
    cluster.addLayers(markers);
  }, [observations]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
      data-testid="map"
    />
  );
}
