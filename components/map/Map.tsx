'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { Observation } from '@/types';
import { getIconForTaxon } from '@/lib/sources/inaturalist';
import { COLOR_MAP } from '@/lib/constants';

interface MapProps {
  center: [number, number];
  zoom: number;
  observations: Observation[];
  onObservationClick?: (observation: Observation) => void;
  onMoveEnd?: (center: [number, number], zoom: number) => void;
}

export function Map({
  center,
  zoom,
  observations,
  onObservationClick,
  onMoveEnd,
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markerClusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Create map
    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // Create marker cluster group
    const markerCluster = L.markerClusterGroup({
      maxClusterRadius: 80,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        let size = 'small';
        if (count > 50) size = 'large';
        else if (count > 10) size = 'medium';

        return L.divIcon({
          html: `<div class="marker-cluster marker-cluster-${size}">${count}</div>`,
          className: '',
          iconSize: L.point(
            size === 'large' ? 50 : size === 'medium' ? 40 : 30,
            size === 'large' ? 50 : size === 'medium' ? 40 : 30
          ),
        });
      },
    });

    map.addLayer(markerCluster);

    // Listen to move events
    if (onMoveEnd) {
      map.on('moveend', () => {
        const center = map.getCenter();
        const zoom = map.getZoom();
        onMoveEnd([center.lat, center.lng], zoom);
      });
    }

    mapRef.current = map;
    markerClusterRef.current = markerCluster;

    return () => {
      map.remove();
      mapRef.current = null;
      markerClusterRef.current = null;
    };
  }, []);

  // Update map center and zoom
  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView(center, zoom);
    }
  }, [center, zoom]);

  // Update markers
  useEffect(() => {
    if (!markerClusterRef.current) return;

    // Clear existing markers
    markerClusterRef.current.clearLayers();

    // Add new markers
    observations.forEach((obs) => {
      const icon = getIconForTaxon(obs.taxonClass);
      const color = COLOR_MAP[obs.taxonClass || 'default'] || COLOR_MAP.default;

      const markerIcon = L.divIcon({
        html: `<div class="wildlife-marker" style="color: ${color};">${icon}</div>`,
        className: '',
        iconSize: L.point(32, 32),
        iconAnchor: L.point(16, 16),
      });

      const marker = L.marker([obs.latitude, obs.longitude], {
        icon: markerIcon,
      });

      // Add popup
      const popupContent = `
        <div class="p-2">
          <div class="font-semibold">${obs.commonName}</div>
          <div class="text-xs text-gray-600 italic">${obs.scientificName}</div>
          ${obs.photoThumbnail ? `<img src="${obs.photoThumbnail}" class="w-full mt-2 rounded" />` : ''}
          <div class="text-xs text-gray-500 mt-2">${obs.placeName || 'Unknown location'}</div>
        </div>
      `;

      marker.bindPopup(popupContent);

      // Add click handler
      if (onObservationClick) {
        marker.on('click', () => {
          onObservationClick(obs);
        });
      }

      markerClusterRef.current!.addLayer(marker);
    });
  }, [observations, onObservationClick]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
    />
  );
}
