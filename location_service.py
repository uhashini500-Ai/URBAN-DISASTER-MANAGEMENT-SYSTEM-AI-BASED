import requests

def search_location(location):
    """
    Find a location using OpenStreetMap Nominatim.
    """

    url = "https://nominatim.openstreetmap.org/search"

    params = {
        "q": location,
        "format": "jsonv2",
        "limit": 1
    }

    headers = {
        "User-Agent": "AIUrbanDisasterManagement/1.0"
    }

    try:
        response = requests.get(
            url,
            params=params,
            headers=headers,
            timeout=15
        )

        response.raise_for_status()
        results = response.json()

        if not results:
            return {
                "success": False,
                "message": "Location not found."
            }

        place = results[0]

        return {
            "success": True,
            "name": place.get("display_name"),
            "latitude": float(place["lat"]),
            "longitude": float(place["lon"])
        }

    except requests.RequestException as error:
        return {
            "success": False,
            "message": f"Location search failed: {error}"
        }