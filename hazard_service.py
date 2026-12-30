def get_hazard_information(location):
    """
    Return the disaster hazard categories to investigate.
    This does not claim that a hazard is currently present.
    """

    hazards = [
        {
            "type": "Flood",
            "description": "Heavy rainfall, river overflow and urban waterlogging."
        },
        {
            "type": "Cyclone",
            "description": "Strong winds, heavy rainfall and storm-related impacts."
        },
        {
            "type": "Tsunami",
            "description": "Coastal areas may be exposed to tsunami hazards."
        },
        {
            "type": "Earthquake",
            "description": "Ground shaking and related structural damage."
        }
    ]

    return {
        "location": location,
        "hazards_to_check": hazards,
        "data_status": "Official location-specific hazard data not connected yet.",
        "message": (
            "These are hazard categories for further investigation, "
            "not confirmed risks or live disaster alerts."
        )
    }