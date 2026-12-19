from fastapi.responses import JSONResponse


async def validation_error(request, exc):
    # Never echo passwords, uploaded data or private form inputs in errors.
    return JSONResponse({"detail": exc.errors()[0]["msg"]}, status_code=422)
