/**
 * Google Calendar Integration
 * For appointment scheduling and availability checking
 */

interface GoogleCalendarConfig {
  accessToken: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
}

interface CalendarEvent {
  id?: string
  summary: string
  description?: string
  start: {
    dateTime: string
    timeZone?: string
  }
  end: {
    dateTime: string
    timeZone?: string
  }
  attendees?: Array<{
    email: string
    displayName?: string
  }>
  location?: string
  conferenceData?: {
    createRequest: {
      requestId: string
      conferenceSolutionKey: { type: string }
    }
  }
}

interface TimeSlot {
  start: string
  end: string
  available: boolean
}

export class GoogleCalendarClient {
  private accessToken: string
  private refreshToken?: string
  private clientId?: string
  private clientSecret?: string
  private baseUrl = 'https://www.googleapis.com/calendar/v3'

  constructor(config: GoogleCalendarConfig) {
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
    // For now, assume token is valid
  }

  /**
   * Get calendar events in time range
   */
  async getEvents(
    calendarId: string = 'primary',
    timeMin: string,
    timeMax: string
  ): Promise<CalendarEvent[]> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`,
      {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Google Calendar API error: ${error}`)
    }

    const data = await response.json()
    return data.items || []
  }

  /**
   * Get free/busy information
   */
  async getFreeBusy(
    calendarId: string = 'primary',
    timeMin: string,
    timeMax: string
  ): Promise<TimeSlot[]> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(`${this.baseUrl}/freeBusy`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timeMin,
        timeMax,
        items: [{ id: calendarId }],
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Google Calendar API error: ${error}`)
    }

    const data = await response.json()
    const busySlots = data.calendars[calendarId]?.busy || []

    // Convert busy slots to available slots
    // This is a simplified version - in production, you'd calculate available slots
    return []
  }

  /**
   * Create calendar event
   */
  async createEvent(
    calendarId: string = 'primary',
    event: CalendarEvent
  ): Promise<CalendarEvent> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1`,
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
      throw new Error(`Google Calendar API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * Update calendar event
   */
  async updateEvent(
    calendarId: string = 'primary',
    eventId: string,
    event: Partial<CalendarEvent>
  ): Promise<CalendarEvent> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Google Calendar API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * Delete calendar event
   */
  async deleteEvent(calendarId: string = 'primary', eventId: string): Promise<void> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Google Calendar API error: ${error}`)
    }
  }

  /**
   * Get available time slots
   */
  async getAvailableSlots(
    calendarId: string = 'primary',
    startDate: string,
    endDate: string,
    durationMinutes: number = 30,
    businessHours?: { start: string; end: string }
  ): Promise<TimeSlot[]> {
    const events = await this.getEvents(calendarId, startDate, endDate)
    const busySlots: Array<{ start: string; end: string }> = events.map(event => ({
      start: event.start.dateTime || event.start.date || '',
      end: event.end.dateTime || event.end.date || '',
    }))

    // Calculate available slots
    // This is simplified - in production, you'd need more sophisticated logic
    const availableSlots: TimeSlot[] = []

    // Implementation would iterate through time range and find gaps
    // For now, return empty array as placeholder

    return availableSlots
  }

  /**
   * Create meeting with Google Meet link
   */
  async createMeeting(
    calendarId: string = 'primary',
    summary: string,
    startTime: string,
    endTime: string,
    attendees: string[],
    description?: string
  ): Promise<{ event: CalendarEvent; meetLink?: string }> {
    const event: CalendarEvent = {
      summary,
      description,
      start: { dateTime: startTime, timeZone: 'UTC' },
      end: { dateTime: endTime, timeZone: 'UTC' },
      attendees: attendees.map(email => ({ email })),
      conferenceData: {
        createRequest: {
          requestId: `${Date.now()}-${Math.random()}`,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
    }

    const createdEvent = await this.createEvent(calendarId, event)

    return {
      event: createdEvent,
      meetLink: createdEvent.conferenceData?.entryPoints?.[0]?.uri,
    }
  }
}

