import { describe, expect, it } from 'vitest'
import { mapImageUrl, mapScript, placeLink, toMapImage, toPlace, zoomFor } from './reading-wiki-map'

describe('wiki map', () => {
  it('zooms by the kind of place, or by its size', () => {
    expect(zoomFor('51_30_26_N_0_7_39_W_region:GB_type:city(9122909)')).toBe(9)
    expect(zoomFor('47_N_8_E_type:city(250,000)')).toBe(11)
    expect(zoomFor('47_N_8_E_type:city')).toBe(12)
    expect(zoomFor('31.2148_N_29.886_E_region:EG_type:landmark_source:dewiki')).toBe(15)
    expect(zoomFor('46_N_2_E_type:country')).toBe(5)
    expect(zoomFor('26.9;82_dim:2000')).toBe(13)
    expect(zoomFor('26.9;82_dim:500km')).toBe(5)
    expect(zoomFor('')).toBe(12)
  })

  it('keeps a place on Earth with a web map server', () => {
    expect(
      toPlace({
        lat: 31.2148,
        lon: 29.886,
        params: 'type:landmark',
        mapServer: 'https://maps.wikimedia.org/x'
      })
    ).toEqual({ lat: 31.2148, lon: 29.886, zoom: 15, mapServer: 'https://maps.wikimedia.org' })
    expect(toPlace({ lat: 91, lon: 0, mapServer: 'https://maps.wikimedia.org' })).toBeNull()
    expect(toPlace({ lat: '1', lon: 0, mapServer: 'https://maps.wikimedia.org' })).toBeNull()
    expect(
      toPlace({
        lat: 1,
        lon: 2,
        params: 'globe:moon_type:landmark',
        mapServer: 'https://maps.wikimedia.org'
      })
    ).toBeNull()
    expect(toPlace({ lat: 1, lon: 2, mapServer: '' })).toBeNull()
    expect(toPlace({ lat: 1, lon: 2, mapServer: 'javascript:alert(1)' })).toBeNull()
  })

  it('builds the map image and OpenStreetMap addresses', () => {
    const place = { lat: 51.50722, lon: -0.1275, zoom: 9, mapServer: 'https://maps.wikimedia.org' }
    expect(mapImageUrl(place, 420, 380)).toBe(
      'https://maps.wikimedia.org/img/osm-intl,9,51.50722,-0.12750,420x380@2x.png'
    )
    expect(placeLink(place)).toBe(
      'https://www.openstreetmap.org/?mlat=51.50722&mlon=-0.12750#map=9/51.50722/-0.12750'
    )
    expect(mapScript('https://m.test/"x"')).toContain('fetch("https://m.test/\\"x\\""')
  })

  it('takes only a picture back from the page', () => {
    expect(toMapImage('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    )
    expect(toMapImage('data:text/html;base64,PGI+')).toBeNull()
    expect(toMapImage('https://m.test/a.png')).toBeNull()
    expect(toMapImage('data:image/png;base64,abc"><script>')).toBeNull()
    expect(toMapImage(null)).toBeNull()
  })
})
