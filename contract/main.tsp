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
  MEETING_TYPE_NOT_FOUND,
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

model Slot {
  start: utcDateTime;
  end: utcDateTime;
}

model CalendarDay {
  @pattern("^\\d{4}-\\d{2}-\\d{2}$")
  date: string;

  slots: Slot[];
}

model BookingWindow {
  @pattern("^\\d{4}-\\d{2}-\\d{2}$")
  startDate: string;

  @pattern("^\\d{4}-\\d{2}-\\d{2}$")
  endDateExclusive: string;
}

model SlotsCalendar {
  timeZone: string;
  window: BookingWindow;
  days: CalendarDay[];
}

model SlotsCalendarResponse {
  data: SlotsCalendar;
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

  @get
  @route("/{id}/slots")
  @operationId("getMeetingTypeSlots")
  getMeetingTypeSlots(@path id: string):
    | {
        @statusCode statusCode: 200;
        @body body: SlotsCalendarResponse;
      }
    | {
        @statusCode statusCode: 404;
        @body body: ErrorResponse;
      };
}
