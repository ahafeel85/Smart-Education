"""Custom HTTP exceptions and centralized exception handlers."""

from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse


class EduMindException(HTTPException):
    def __init__(
        self,
        detail: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        error_code: str = "BAD_REQUEST",
    ) -> None:
        super().__init__(status_code=status_code, detail=detail)
        self.error_code = error_code


class AuthenticationError(EduMindException):
    def __init__(self, detail: str = "Authentication required") -> None:
        super().__init__(
            detail=detail,
            status_code=status.HTTP_401_UNAUTHORIZED,
            error_code="UNAUTHORIZED",
        )


class AuthorizationError(EduMindException):
    def __init__(self, detail: str = "You do not have permission for this action") -> None:
        super().__init__(
            detail=detail,
            status_code=status.HTTP_403_FORBIDDEN,
            error_code="FORBIDDEN",
        )


class NotFoundError(EduMindException):
    def __init__(self, detail: str = "Requested resource not found") -> None:
        super().__init__(
            detail=detail,
            status_code=status.HTTP_404_NOT_FOUND,
            error_code="NOT_FOUND",
        )


class ExternalServiceError(EduMindException):
    def __init__(
        self,
        detail: str = "External AI or database service unavailable",
        status_code: int = status.HTTP_502_BAD_GATEWAY,
    ) -> None:
        super().__init__(
            detail=detail,
            status_code=status_code,
            error_code="EXTERNAL_SERVICE_ERROR",
        )


async def edumind_exception_handler(
    _request: Request, exc: EduMindException
) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": exc.error_code,
                "message": exc.detail,
            },
        },
    )
