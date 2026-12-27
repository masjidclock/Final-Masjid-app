import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import './prayerLogic.ts';
import {
  buildGoogleWeatherCurrentUrl,
  fetchGoogleWeather,
  GOOGLE_WEATHER_ATTRIBUTION_HEADER,
  GOOGLE_WEATHER_CACHE_TTL_MS,
  isGoogleMapsQuotaErrorPayload,
  mapGoogleWeatherTypeToWmoCode,
  parseGoogleCurrentConditionsResponse,
} from './googleWeather.ts';
import { mapWmoWeatherCodeToCondition } from './tvThemes.ts';

describe('Google Maps Platform Weather API client & mapping', () => {
  it('uses the mandatory AI Studio attribution header override', () => {
    assert.equal(GOOGLE_WEATHER_ATTRIBUTION_HEADER, 'gmp_mcp_codeassist_v1_aistudio');
    assert.equal(GOOGLE_WEATHER_CACHE_TTL_MS, 15 * 60 * 1000);
  });

  it('builds the official currentConditions:lookup METRIC URL cleanly', () => {
    const url = buildGoogleWeatherCurrentUrl(23.741521, 85.745422, 'TEST_KEY_123');
    assert.ok(url.startsWith('https://weather.googleapis.com/v1/currentConditions:lookup?'));
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get('key'), 'TEST_KEY_123');
    assert.equal(parsed.searchParams.get('location.latitude'), '23.741521');
    assert.equal(parsed.searchParams.get('location.longitude'), '85.745422');
    assert.equal(parsed.searchParams.get('unitsSystem'), 'METRIC');
  });

  it('prevents false rain on dry, clear, cloudy, and CHANCE_OF_SHOWERS conditions', () => {
    assert.equal(mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode('CLEAR')), 'clear');
    assert.equal(mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode('MOSTLY_CLEAR')), 'cloudy');
    assert.equal(mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode('PARTLY_CLOUDY')), 'cloudy');
    assert.equal(mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode('CLOUDY')), 'cloudy');
    assert.equal(mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode('WINDY')), 'cloudy');

    // Critical false-rain regression check: CHANCE_OF_SHOWERS with 0 mm QPF must NOT show rain
    const chanceDryCode = mapGoogleWeatherTypeToWmoCode('CHANCE_OF_SHOWERS', { qpfMm: 0 });
    assert.equal(mapWmoWeatherCodeToCondition(chanceDryCode), 'cloudy');

    // Only when actual precipitation QPF > 0 does CHANCE_OF_SHOWERS map to rain
    const chanceWetCode = mapGoogleWeatherTypeToWmoCode('CHANCE_OF_SHOWERS', { qpfMm: 1.4 });
    assert.equal(mapWmoWeatherCodeToCondition(chanceWetCode), 'rain');
  });

  it('accurately maps active rain, thunderstorm, snow, and dense fog conditions', () => {
    for (const rainType of [
      'LIGHT_RAIN',
      'RAIN',
      'HEAVY_RAIN',
      'LIGHT_RAIN_SHOWERS',
      'RAIN_SHOWERS',
      'HEAVY_RAIN_SHOWERS',
      'SCATTERED_SHOWERS',
      'WIND_AND_RAIN',
    ]) {
      assert.equal(
        mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode(rainType)),
        'rain',
        `${rainType} must map to rain`
      );
    }

    for (const stormType of [
      'THUNDERSTORM',
      'THUNDERSHOWER',
      'LIGHT_THUNDERSTORM_RAIN',
      'SCATTERED_THUNDERSTORMS',
      'HEAVY_THUNDERSTORM',
      'HAIL',
    ]) {
      assert.equal(
        mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode(stormType)),
        'storm',
        `${stormType} must map to storm`
      );
    }

    for (const snowType of ['LIGHT_SNOW', 'SNOW', 'HEAVY_SNOW', 'SNOWSTORM', 'RAIN_AND_SNOW']) {
      assert.equal(
        mapWmoWeatherCodeToCondition(mapGoogleWeatherTypeToWmoCode(snowType)),
        'snow',
        `${snowType} must map to snow`
      );
    }

    const mistCode = mapGoogleWeatherTypeToWmoCode('CLOUDY', {
      visibilityKm: 0.6,
      relativeHumidity: 94,
    });
    assert.equal(mapWmoWeatherCodeToCondition(mistCode), 'mist');
  });

  it('parses official Google Weather API currentConditions:lookup JSON safely', () => {
    const sampleResponse = {
      currentTime: '2026-04-12T08:15:00Z',
      isDaytime: true,
      weatherCondition: {
        iconBaseUri: 'https://maps.gstatic.com/weather/v1/sunny',
        description: { text: 'Sunny', languageCode: 'en' },
        type: 'CLEAR',
      },
      temperature: { degrees: 31.6, unit: 'CELSIUS' },
      feelsLikeTemperature: { degrees: 33.2, unit: 'CELSIUS' },
      relativeHumidity: 42,
      precipitation: {
        probability: { percent: 5, type: 'RAIN' },
        qpf: { quantity: 0, unit: 'MILLIMETERS' },
      },
      wind: {
        speed: { value: 11.4, unit: 'KILOMETERS_PER_HOUR' },
      },
      visibility: { distance: 10, unit: 'KILOMETERS' },
    };

    const parsed = parseGoogleCurrentConditionsResponse(sampleResponse);
    assert.ok(parsed);
    assert.equal(parsed.source, 'google');
    assert.equal(parsed.temp, 32);
    assert.equal(parsed.apparentTemp, 33);
    assert.equal(parsed.humidity, 42);
    assert.equal(parsed.windSpeed, 11);
    assert.equal(parsed.precipitation, 0);
    assert.equal(parsed.weatherCode, 0);
    assert.equal(parsed.icon, '☀️');
    assert.equal(parsed.conditionType, 'CLEAR');
    assert.equal(parsed.conditionText, 'Sunny');
    assert.equal(parsed.isDaytime, true);
  });

  it('never crashes on 429 or malformed payloads and detects quota exhaustion without false positives', () => {
    assert.equal(parseGoogleCurrentConditionsResponse(null), null);
    assert.equal(parseGoogleCurrentConditionsResponse({ error: { code: 429, status: 'RESOURCE_EXHAUSTED' } }), null);

    assert.equal(isGoogleMapsQuotaErrorPayload(429, {}), true);
    assert.equal(
      isGoogleMapsQuotaErrorPayload(403, { error: { status: 'RESOURCE_EXHAUSTED' } }),
      true
    );
    assert.equal(isGoogleMapsQuotaErrorPayload(200, { status: 'OVER_QUERY_LIMIT' }), true);

    // No false positives on standard empty/404/500 responses
    assert.equal(isGoogleMapsQuotaErrorPayload(404, { error: 'Not found' }), false);
    assert.equal(isGoogleMapsQuotaErrorPayload(500, { error: 'Internal error' }), false);
    assert.equal(isGoogleMapsQuotaErrorPayload(200, { temperature: { degrees: 28 } }), false);
  });

  it('sends X-Goog-Maps-Solution-ID header on direct fallback and surfaces quotaExceeded on 429', async () => {
    const capturedHeaders: Record<string, string> = {};
    const mockDirectFetch: typeof fetch = async (_input, init) => {
      const headers = (init?.headers || {}) as Record<string, string>;
      Object.assign(capturedHeaders, headers);
      return new Response(
        JSON.stringify({
          isDaytime: true,
          weatherCondition: { type: 'PARTLY_CLOUDY', description: { text: 'Partly cloudy' } },
          temperature: { degrees: 29.1, unit: 'CELSIUS' },
          feelsLikeTemperature: { degrees: 30.0, unit: 'CELSIUS' },
          relativeHumidity: 55,
          wind: { speed: { value: 9, unit: 'KILOMETERS_PER_HOUR' } },
          precipitation: { qpf: { quantity: 0, unit: 'MILLIMETERS' } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const okResult = await fetchGoogleWeather(23.741521, 85.745422, {
      fetchImpl: mockDirectFetch,
      proxyUrls: [],
      apiKey: 'FAKE_KEY',
    });
    assert.equal(okResult.quotaExceeded, false);
    assert.equal(okResult.data?.temp, 29);
    assert.equal(okResult.data?.conditionType, 'PARTLY_CLOUDY');
    assert.equal(capturedHeaders['X-Goog-Maps-Solution-ID'], 'gmp_mcp_codeassist_v1_aistudio');

    const mock429Fetch: typeof fetch = async () =>
      new Response(JSON.stringify({ error: 'quota_exceeded', status: 'RESOURCE_EXHAUSTED' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      });

    const quotaResult = await fetchGoogleWeather(23.741521, 85.745422, {
      fetchImpl: mock429Fetch,
      proxyUrls: ['/api/weather/current?lat=23.74&lng=85.74'],
    });
    assert.equal(quotaResult.quotaExceeded, true);
    assert.equal(quotaResult.data, null);
  });
});
