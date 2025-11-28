/**
 * Zoom Integration
 * For video conferencing and meeting scheduling
 */

interface ZoomConfig {
  accountId: string
  clientId: string
  clientSecret: string
}

interface ZoomMeeting {
  id?: string
  topic: string
  type: number // 1 = Instant, 2 = Scheduled, 3 = Recurring, 8 = Recurring with fixed time
  start_time?: string
  duration?: number
  timezone?: string
  password?: string
  agenda?: string
  settings?: {
    host_video?: boolean
    participant_video?: boolean
    join_before_host?: boolean
    mute_upon_entry?: boolean
    waiting_room?: boolean
    approval_type?: number
    auto_recording?: string
  }
}

interface ZoomMeetingResponse {
  id: string
  join_url: string
  start_url: string
  password?: string
  topic: string
  start_time?: string
  duration?: number
}

export class ZoomClient {
  private accountId: string
  private clientId: string
  private clientSecret: string
  private accessToken?: string
  private tokenExpiry?: number
  private baseUrl = 'https://api.zoom.us/v2'

  constructor(config: ZoomConfig) {
    this.accountId = config.accountId
    this.clientId = config.clientId
    this.clientSecret = config.clientSecret
  }

  /**
   * Get OAuth access token
   */
  private async getAccessToken(): Promise<string> {
    // Check if token is still valid
    if (this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      return this.accessToken
    }

    // Request new token
    const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')

    const response = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${this.accountId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Zoom OAuth error: ${error}`)
    }

    const data = await response.json()
    this.accessToken = data.access_token
    this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000 // Refresh 1 minute before expiry

    return this.accessToken
  }

  /**
   * Create Zoom meeting
   */
  async createMeeting(meeting: ZoomMeeting): Promise<ZoomMeetingResponse> {
    const token = await this.getAccessToken()

    const response = await fetch(`${this.baseUrl}/users/me/meetings`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(meeting),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Zoom API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * Get meeting details
   */
  async getMeeting(meetingId: string): Promise<ZoomMeetingResponse> {
    const token = await this.getAccessToken()

    const response = await fetch(`${this.baseUrl}/meetings/${meetingId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Zoom API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * Update meeting
   */
  async updateMeeting(meetingId: string, meeting: Partial<ZoomMeeting>): Promise<void> {
    const token = await this.getAccessToken()

    const response = await fetch(`${this.baseUrl}/meetings/${meetingId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(meeting),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Zoom API error: ${error}`)
    }
  }

  /**
   * Delete meeting
   */
  async deleteMeeting(meetingId: string): Promise<void> {
    const token = await this.getAccessToken()

    const response = await fetch(`${this.baseUrl}/meetings/${meetingId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Zoom API error: ${error}`)
    }
  }

  /**
   * Create scheduled meeting for support consultation
   */
  async createSupportMeeting(
    topic: string,
    startTime: string,
    durationMinutes: number = 30,
    customerEmail?: string
  ): Promise<{ meetingId: string; joinUrl: string; startUrl: string; password?: string }> {
    const meeting = await this.createMeeting({
      topic,
      type: 2, // Scheduled meeting
      start_time: startTime,
      duration: durationMinutes,
      timezone: 'UTC',
      settings: {
        host_video: true,
        participant_video: true,
        join_before_host: false,
        mute_upon_entry: true,
        waiting_room: true,
        approval_type: 0, // Automatically approve
        auto_recording: 'none', // Don't auto-record (compliance)
      },
    })

    return {
      meetingId: meeting.id,
      joinUrl: meeting.join_url,
      startUrl: meeting.start_url,
      password: meeting.password,
    }
  }
}

