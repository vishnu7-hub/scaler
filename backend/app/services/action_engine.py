"""Safe action planning for JANASETU.

This release intentionally runs in simulation mode. It validates and previews
allow-listed actions; it never invokes shell commands or controls the host OS.
"""
from dataclasses import dataclass
from typing import Any

@dataclass(frozen=True)
class ActionSpec:
    name: str
    description: str
    requires_approval: bool
    parameters: tuple[str, ...] = ()

ACTIONS = {
    "open_application": ActionSpec("open_application", "Open an allow-listed desktop application", False, ("application",)),
    "open_website": ActionSpec("open_website", "Open a website in the default browser", False, ("url",)),
    "create_folder": ActionSpec("create_folder", "Create a folder in an explicitly selected location", True, ("name", "parent")),
    "find_file": ActionSpec("find_file", "Search an explicitly selected folder", False, ("query", "location")),
    "take_screenshot": ActionSpec("take_screenshot", "Capture the current screen", True, ()),
    "delete_file": ActionSpec("delete_file", "Delete a selected file", True, ("path",)),
    "simulated_bill_payment": ActionSpec("simulated_bill_payment", "Record a fictional bill payment confirmation in simulation mode", True, ("amount", "connection")),
    "simulated_service_task": ActionSpec("simulated_service_task", "Record a fictional service workflow confirmation in simulation mode", True, ("workflow", "details")),
}

APP_ALLOWLIST = {"chrome", "edge", "firefox", "vscode", "notepad", "calculator"}

class ActionValidationError(ValueError):
    pass

def plan_action(action: str, parameters: dict[str, Any] | None = None) -> dict[str, Any]:
    params = parameters or {}
    spec = ACTIONS.get(action)
    if not spec:
        raise ActionValidationError("This action is not supported.")
    missing = [key for key in spec.parameters if not isinstance(params.get(key), str) or not params[key].strip()]
    if missing:
        raise ActionValidationError("Missing required information: " + ", ".join(missing))
    clean = {key: params[key].strip() for key in spec.parameters}
    if action == "open_application" and clean["application"].lower() not in APP_ALLOWLIST:
        raise ActionValidationError("That application is not in the approved application list.")
    if action == "open_website":
        url = clean["url"].lower()
        if not (url.startswith("https://") or url.startswith("http://")):
            raise ActionValidationError("Only http:// and https:// website addresses are accepted.")
    if action == "simulated_bill_payment" and (not clean["amount"].isdigit() or clean["connection"].lower() != "home"):
        raise ActionValidationError("Only the fictional home sample can be used for this simulation.")
    if action == "simulated_service_task" and clean["workflow"] not in {"train_booking", "doctor_appointment", "desktop_operation"}:
        raise ActionValidationError("This service workflow is not available in simulation mode.")
    if action in {"create_folder", "delete_file", "take_screenshot"}:
        approval = True
    else:
        approval = spec.requires_approval
    return {
        "task_id": None,
        "action": action,
        "description": spec.description,
        "parameters": clean,
        "status": "awaiting_approval" if approval else "ready",
        "requires_approval": approval,
        "execution_mode": "simulation",
        "notice": "Preview only. No device action has been performed.",
    }

def execute_simulated(plan: dict[str, Any], approved: bool = False) -> dict[str, Any]:
    if plan.get("execution_mode") != "simulation":
        raise ActionValidationError("Unsupported execution mode.")
    if plan.get("requires_approval") and not approved:
        return {**plan, "status": "awaiting_approval", "result": None,
                "notice": "Approval is required. No action was performed."}
    return {**plan, "status": "simulated_success", "result": {
        "message": f"The '{plan['action']}' action passed validation in simulation mode.",
        "performed": False,
    }, "notice": "Simulation completed. Connect a trusted device agent to perform real actions."}
