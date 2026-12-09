export {};

declare global {
  interface MapPlace {
    label: string;
    lat: number;
    lng: number;
    locality?: string;
  }

  interface MapHandle {
    destroy?: () => void;
    selectPlace?: (index: number) => void;
  }

  interface MapHelpersMountOptions {
    places: MapPlace[];
    rows: HTMLElement[];
    baseStyle?: string;
    overlays?: unknown[];
    showNavigationControl?: boolean;
    navigationControlPosition?: string;
    hideNavigationCompass?: boolean;
    touchZoomRotate?: boolean;
    center?: { lat: number; lng: number };
    zoom?: number;
    [key: string]: unknown;
  }

  interface MapHelpersApi {
    mountPlaceListMap: (
      container: HTMLElement,
      options: MapHelpersMountOptions,
      onUnavailable: () => void,
    ) => MapHandle | null;
    buildStaticMapUrl: (options: Record<string, unknown>) => string;
    mapsDirectionsUrl: (destination: Record<string, unknown>, options?: Record<string, unknown>) => string | null;
    mapsSearchUrl: (place: Record<string, unknown>) => string | null;
  }

  interface Window {
    MapHelpers?: MapHelpersApi;
  }

  const MapHelpers: MapHelpersApi;
}
