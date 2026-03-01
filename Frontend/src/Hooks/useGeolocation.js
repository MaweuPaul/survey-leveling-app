import { useState, useCallback } from 'react';

/**
 * useGeolocation — returns a getUserLocation() trigger and state.
 * Suitable for one-shot location requests in forms.
 */
const useGeolocation = () => {
  const [state, setState] = useState({
    loading: false,
    error: null,
    coords: null, // { latitude, longitude, accuracy }
  });

  const getUserLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState(s => ({ ...s, error: 'Geolocation is not supported by your browser' }));
      return;
    }
    setState(s => ({ ...s, loading: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          loading: false,
          error: null,
          coords: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          },
        });
      },
      (err) => {
        const msgs = {
          1: 'Location permission denied. Please allow location access.',
          2: 'Location unavailable.',
          3: 'Location request timed out.',
        };
        setState({ loading: false, error: msgs[err.code] || err.message, coords: null });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  return { ...state, getUserLocation };
};

export default useGeolocation;
