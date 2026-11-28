from pydantic import BaseModel

class QRScanRequest(BaseModel):
    station_id: str
    worker_id: str
    bundle_id: str
    cycle_time_sec: float
    defect_pcs: int = 0

class StyleConfigRequest(BaseModel):
    style_code: str
    fabric_type: str
    target_smv: float

class LoginRequest(BaseModel):
    role: str
    password: str

class ChangePasswordRequest(BaseModel):
    target_role: str
    new_password: str

class MechanicCallRequest(BaseModel):
    station_id: str
    worker_id: str
    issue: str = "Machine Breakdown / Thread Break"