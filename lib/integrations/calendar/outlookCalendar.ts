/**
 * Microsoft Outlook Calendar Integration
 * For appointment scheduling and availability checking
 */

interface OutlookCalendarConfig {
  accessToken: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
}

interface CalendarEvent {
  id?: string
  subject: string
  body?: {
    contentType: string
    content: string
  }
  start: {
    dateTime: string
    timeZone: string
  }
  end: {
    dateTime: string
    timeZone: string
  }
  attendees?: Array<{
    emailAddress: {
      address: string
      name?: string
    }
    type: string
  }>
  location?: {
    displayName: string
  }
  isOnlineMeeting?: boolean
  onlineMeetingProvider?: string
}

interface TimeSlot {
  start: string
  end: string
  available: boolean
}

export class OutlookCalendarClient {
  private accessToken: string
  private refreshToken?: string
  private clientId?: string
  private clientSecret?: string
  private baseUrl = 'https://graph.microsoft.com/v1.0'

  constructor(config: OutlookCalendarConfig) {
    this.accessToken = config.accessToken
    this.refreshToken = config.refreshToken
    this.clientId = config.clientId
    this.clientSecret = config.clientSecret
  }

  /**
   * Refresh access token if needed
   */
  private async refreshAccessTokenIfNeeded(): Promise<void> {
    if (!this.refreshToken || !this.clientId || !this.clientSecret) {
      return
    }

    // In production, implement token refresh logic
  }

  /**
   * Get calendar events in time range
   */
  async getEvents(
    calendarId: string = 'calendar',
    startDateTime: string,
    endDateTime: string
  ): Promise<CalendarEvent[]> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/me/calendars/${calendarId}/calendarView?startDateTime=${encodeURIComponent(startDateTime)}&endDateTime=${encodeURIComponent(endDateTime)}&$orderby=start/dateTime`,
      {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    const data = await response.json()
    return data.value || []
  }

  /**
   * Get calendar availability
   */
  async getCalendarAvailability(
    startDateTime: string,
    endDateTime: string,
    schedules?: string[]
  ): Promise<TimeSlot[]> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(`${this.baseUrl}/me/calendar/getSchedule`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        schedules: schedules || ['me'],
        startTime: {
          dateTime: startDateTime,
          timeZone: 'UTC',
        },
        endTime: {
          dateTime: endDateTime,
          timeZone: 'UTC',
        },
        availabilityViewInterval: 30,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    const data = await response.json()
    // Parse availability data
    return []
  }

  /**
   * Create calendar event
   */
  async createEvent(
    calendarId: string = 'calendar',
    event: CalendarEvent
  ): Promise<CalendarEvent> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/me/calendars/${calendarId}/events`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * Update calendar event
   */
  async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>
  ): Promise<CalendarEvent> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(`${this.baseUrl}/me/events/${eventId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * Delete calendar event
   */
  async deleteEvent(eventId: string): Promise<void> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(`${this.baseUrl}/me/events/${eventId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }
  }

  /**
   * Create Teams meeting
   */
  async createTeamsMeeting(
    calendarId: string = 'calendar',
    subject: string,
    startTime: string,
    endTime: string,
    attendees: string[],
    body?: string
  ): Promise<{ event: CalendarEvent; joinUrl?: string }> {
    const event: CalendarEvent = {
      subject,
      body: body ? { contentType: 'html', content: body } : undefined,
      start: { dateTime: startTime, timeZone: 'UTC' },
      end: { dateTime: endTime, timeZone: 'UTC' },
      attendees: attendees.map(email => ({
        emailAddress: { address: email },
        type: 'required',
      })),
      isOnlineMeeting: true,
      onlineMeetingProvider: 'teamsForBusiness',
    }

    const createdEvent = await this.createEvent(calendarId, event)

    return {
      event: createdEvent,
      joinUrl: createdEvent.onlineMeeting?.joinUrl,
    }
  }
}

