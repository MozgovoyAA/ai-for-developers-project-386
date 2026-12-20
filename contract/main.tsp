import "@typespec/http";
import "@typespec/openapi";

using TypeSpec.Http;
using TypeSpec.OpenAPI;

@service(#{ title: "Calendar Calls API" })
namespace CalendarCalls;

enum ErrorCode {
  INVALID_JSON,
  VALIDATION_ERROR,
  MEETING_TYPE_ALREADY_EXISTS,
}

model ErrorResponse {
  code: ErrorCode;
  message: string;
  fields?: Record<string>;
}

model MeetingType {
  @minLength(1)
  @maxLength(64)
  @pattern("^[a-z0-9]+(?:-[a-z0-9]+)*$")
  id: string;

  @minLength(1)
  @maxLength(100)
  name: string;

  @minLength(1)
  @maxLength(1000)
  description: string;

  @minValue(1)
  @maxValue(540)
  durationMinutes: int32;
}

model CreateMeetingTypeRequest {
  @minLength(1)
  @maxLength(64)
  @pattern("^[a-z0-9]+(?:-[a-z0-9]+)*$")
  id: string;

  @minLength(1)
  @maxLength(100)
  name: string;

  @minLength(1)
  @maxLength(1000)
  description: string;

  @minValue(1)
  @maxValue(540)
  durationMinutes: int32;
}

model MeetingTypeDataResponse {
  data: MeetingType;
}

model MeetingTypeListResponse {
  data: MeetingType[];
}

@route("/api/meeting-types")
@tag("MeetingTypes")
interface MeetingTypes {
  @post
  @operationId("createMeetingType")
  createMeetingType(@body body: CreateMeetingTypeRequest):
    | {
        @statusCode statusCode: 201;
        @body body: MeetingTypeDataResponse;
      }
    | {
        @statusCode statusCode: 400;
        @body body: ErrorResponse;
      }
    | {
        @statusCode statusCode: 409;
        @body body: ErrorResponse;
      }
    | {
        @statusCode statusCode: 422;
        @body body: ErrorResponse;
      };

  @get
  @operationId("listMeetingTypes")
  listMeetingTypes(): {
    @statusCode statusCode: 200;
    @body body: MeetingTypeListResponse;
  };
}
