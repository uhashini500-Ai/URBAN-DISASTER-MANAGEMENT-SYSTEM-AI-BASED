document.addEventListener("DOMContentLoaded", function () {

    // ==================================
    // 1. FLOOD RISK PREDICTION
    // ==================================

    const predictionForm =
        document.getElementById("predictionForm");

    predictionForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const rainfall =
            document.getElementById("rainfall").value;

        const water =
            document.getElementById("water").value;

        const elevation =
            document.getElementById("elevation").value;

        const population =
            document.getElementById("population").value;

        const resultDiv =
            document.getElementById("result");

        resultDiv.textContent = "Predicting flood risk...";

        try {

            const response = await fetch("/predict", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    rainfall_mm: Number(rainfall),

                    water_level_cm: Number(water),

                    elevation_m: Number(elevation),

                    population_density: Number(population)

                })

            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Prediction failed"
                );
            }

            resultDiv.replaceChildren();

            const heading = document.createElement("h3");
            heading.textContent = "Prediction Result";

            const riskText = document.createElement("p");
            riskText.textContent =
                "Risk: " + data.predicted_risk;

            const confidenceText = document.createElement("p");
            confidenceText.textContent =
                "Confidence: " + data.confidence;

            const messageText = document.createElement("p");
            messageText.textContent =
                data.message || "";

            resultDiv.append(
                heading,
                riskText,
                confidenceText,
                messageText
            );

        } catch (error) {

            resultDiv.textContent =
                "Error: " + error.message;

        }

    });


    // ==================================
    // 2. INITIALIZE INTERACTIVE MAP
    // ==================================

    const map = L.map("map").setView(
        [10.9254, 79.8380],
        8
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }
    ).addTo(map);

    let locationMarker = null;

    const placesLayer = L.layerGroup().addTo(map);


    // ==================================
    // 3. LOCATION SEARCH
    // ==================================

    const searchButton =
        document.getElementById("searchLocationBtn");

    const locationInput =
        document.getElementById("locationInput");

    const locationStatus =
        document.getElementById("locationStatus");


    searchButton.addEventListener("click", searchLocation);

    locationInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            event.preventDefault();
            searchLocation();
        }

    });


    async function searchLocation() {

        const location = locationInput.value.trim();

        if (!location) {

            locationStatus.textContent =
                "Please enter a location.";

            return;
        }

        searchButton.disabled = true;

        locationStatus.textContent =
            "Searching location...";

        try {

            const response = await fetch(
                "/location/search?location=" +
                encodeURIComponent(location)
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Location not found"
                );

            }

            const latitude = data.latitude;
            const longitude = data.longitude;

            map.setView(
                [latitude, longitude],
                14
            );

            if (locationMarker) {
                map.removeLayer(locationMarker);
            }

            locationMarker = L.marker(
                [latitude, longitude]
            ).addTo(map);

            locationMarker.bindPopup(
                "<b>Selected Location</b><br>" +
                data.name
            ).openPopup();

            locationStatus.textContent =
                "Location found: " + data.name;

            map.invalidateSize();

            // Get nearby places
            await getNearbyPlaces(latitude, longitude);

            // Get general hazard categories
            await getHazardInformation(data.name);

        } catch (error) {

            locationStatus.textContent =
                "Error: " + error.message;

        } finally {

            searchButton.disabled = false;

        }

    }


    // ==================================
    // 4. NEARBY EMERGENCY FACILITIES
    // ==================================

    async function getNearbyPlaces(latitude, longitude) {

        const placesDiv =
            document.getElementById("nearbyPlaces");

        placesDiv.textContent =
            "Loading nearby facilities...";

        placesLayer.clearLayers();

        try {

            const response = await fetch(
                "/places/nearby?latitude=" +
                latitude +
                "&longitude=" +
                longitude +
                "&radius=3000"
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail || "Unable to find nearby places"
                );

            }

            placesDiv.replaceChildren();

            if (!data.places || data.places.length === 0) {

                placesDiv.textContent =
                    "No nearby facilities found in the available OpenStreetMap data.";

                return;
            }

            data.places.forEach(function (place) {

                const marker = L.marker([
                    place.latitude,
                    place.longitude
                ]).addTo(placesLayer);

                marker.bindPopup(
                    "<b>" + escapeHTML(place.name) +
                    "</b><br>" +
                    escapeHTML(place.category)
                );

                const item = document.createElement("div");

                item.className = "place-item";

                const name = document.createElement("strong");
                name.textContent = place.name;

                const category = document.createElement("p");
                category.textContent =
                    "Category: " + place.category;

                item.append(name, category);

                placesDiv.appendChild(item);

            });

            const count = document.createElement("p");

            count.textContent =
                "Facilities found: " + data.count;

            placesDiv.prepend(count);

        } catch (error) {

            placesDiv.textContent =
                "Nearby places error: " + error.message;

        }

    }


    // ==================================
    // 5. DISASTER HAZARD INFORMATION
    // ==================================

    async function getHazardInformation(location) {

        const hazardDiv =
            document.getElementById("hazardInfo");

        hazardDiv.textContent =
            "Loading hazard information...";

        try {

            const response = await fetch(
                "/hazards?location=" +
                encodeURIComponent(location)
            );

            const data = await response.json();

            if (!response.ok) {throw new Error(
                    data.detail || "Unable to get hazard information"
                );

            }

            hazardDiv.replaceChildren();

            const locationTitle =
                document.createElement("h3");

            locationTitle.textContent =
                "Location: " + data.location;

            hazardDiv.appendChild(locationTitle);

            data.hazards_to_check.forEach(function (hazard) {

                const item = document.createElement("div");

                item.className = "hazard-item";

                const title = document.createElement("strong");

                title.textContent = hazard.type;

                const description =
                    document.createElement("p");

                description.textContent =
                    hazard.description;

                item.append(title, description);

                hazardDiv.appendChild(item);

            });

            const status = document.createElement("p");

            status.textContent = data.message;

            hazardDiv.appendChild(status);

        } catch (error) {

            hazardDiv.textContent =
                "Hazard information error: " + error.message;

        }

    }


    // ==================================
    // 6. SAFE TEXT HANDLING
    // ==================================

    function escapeHTML(value) {

        return String(value).replace(
            /[&<>"']/g,
            function (character) {

                const entities = {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;"
                };

                return entities[character];

            }
        );

    }

});