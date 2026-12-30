import requests

def find_nearby_places(latitude, longitude, radius=1500):

    # Try two Overpass servers
    servers = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter"
    ]

    query = f"""
    [out:json][timeout:20];
    (
      nwr["amenity"~"hospital|clinic|doctors|pharmacy|school|police|fire_station|shelter"]
      (around:{radius},{latitude},{longitude});
    );
    out center;
    """

    headers = {
        "User-Agent": "AIUrbanDisasterManagement/1.0",
        "Accept": "application/json"
    }

    for url in servers:

        try:

            response = requests.post(
                url,
                data={"data": query},
                headers=headers,
                timeout=45
            )

            response.raise_for_status()

            results = response.json()

            places = []

            for item in results.get("elements", []):

                tags = item.get("tags", {})

                if item["type"] == "node":

                    lat = item.get("lat")
                    lon = item.get("lon")

                else:

                    center = item.get("center", {})

                    lat = center.get("lat")
                    lon = center.get("lon")

                if lat is None or lon is None:
                    continue

                places.append({

                    "name": tags.get(
                        "name",
                        "Unnamed place"
                    ),

                    "category": tags.get(
                        "amenity",
                        "other"
                    ),

                    "latitude": lat,
                    "longitude": lon

                })

            return {
                "success": True,
                "count": len(places),
                "places": places,
                "message": "Nearby places retrieved successfully."
            }

        except requests.RequestException as error:

            print(f"Overpass server failed: {error}")

            continue

    return {
        "success": False,
        "count": 0,
        "places": [],
        "message": "Nearby places servers are temporarily unavailable. Please try again."
    }