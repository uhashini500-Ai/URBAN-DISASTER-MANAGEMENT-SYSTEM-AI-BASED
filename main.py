from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import pandas as pd
import joblib
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from backend.location_service import search_location
from backend.places_service import find_nearby_places
from backend.hazard_service import get_hazard_information


# Find project directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Load trained ML model
MODEL_PATH = BASE_DIR / "model" / "flood_model.pkl"

model = joblib.load(MODEL_PATH)

# Create FastAPI application
app = FastAPI(
    title="AI Urban Disaster Risk Prediction",
    description="Predict urban flood risk using Machine Learning",
    version="1.0"
)

# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Define input structure
class FloodInput(BaseModel):

    rainfall_mm: float = Field(ge=0, le=1000)
    water_level_cm: float = Field(ge=0, le=2000)
    elevation_m: float = Field(ge=0, le=10000)
    population_density: float = Field(ge=0, le=1000000)


# Home route
FRONTEND_DIR = BASE_DIR / "frontend"

app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

@app.get("/")
def home():
    return FileResponse(FRONTEND_DIR / "index.html")

# Prediction route
@app.post("/predict")
def predict_flood(data: FloodInput):

    try:

        input_data = pd.DataFrame(
            [[
                data.rainfall_mm,
                data.water_level_cm,
                data.elevation_m,
                data.population_density
            ]],
            columns=[
                "rainfall_mm",
                "water_level_cm",
                "elevation_m",
                "population_density"
            ]
        )

        # Predict flood risk
        prediction = model.predict(input_data)[0]

        # Get prediction probabilities
        probabilities = model.predict_proba(input_data)[0]

        confidence = float(max(probabilities)) * 100

        return {
            "predicted_risk": str(prediction),
            "confidence": round(confidence, 2),
            "message": f"Predicted flood risk: {prediction}"
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
    # Location Search API

@app.get("/location/search")
def location_search(location: str):

    if not location.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a location."
        )

    result = search_location(location)

    if not result["success"]:
        raise HTTPException(
            status_code=404,
            detail=result["message"]
        )

    return result
# Nearby Places API

@app.get("/places/nearby")
def nearby_places(
    latitude: float,
    longitude: float,
    radius: int = 3000
):

    if not 100 <= radius <= 10000:
        raise HTTPException(
            status_code=400,
            detail="Radius must be between 100 and 10000 metres."
        )

    result = find_nearby_places(
        latitude,
        longitude,
        radius
    )

    if not result["success"]:
        raise HTTPException(
            status_code=502,
            detail=result["message"]
        )

    return result
# Disaster Hazard Information API

@app.get("/hazards")
def hazard_information(location: str):

    if not location.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a location."
        )

    return get_hazard_information(location)