export class GeminiService {
  private apiKey: string;
  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyzeSowDocument(content: string): Promise<any> {
    const isImageData = content.startsWith('IMAGE_DATA:');
    
    let requestBody: any;
    
    if (isImageData) {
      const base64Data = content.replace('IMAGE_DATA:', '');
      requestBody = {
        contents: [{
          parts: [
            {
              text: this.getImageAnalysisPrompt()
            },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: base64Data
              }
            }
          ]
        }],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 1,
          maxOutputTokens: 8192,
        }
      };
    } else {
      requestBody = {
        contents: [{
          parts: [{
            text: this.getTextAnalysisPrompt(content)
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 1,
          maxOutputTokens: 8192,
        }
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `HTTP ${response.status}`;
        
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.message) {
            errorMessage = errorData.error.message;
          }
        } catch {
          errorMessage = errorText || `HTTP ${response.status} ${response.statusText}`;
        }
        
        throw new Error(`Gemini API error: ${errorMessage}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('Invalid response format from Gemini API');
      }
      
      const generatedText = data.candidates[0].content.parts[0].text;
      
      // Clean the response text to extract JSON
      let jsonText = generatedText.trim();
      
      // Remove markdown code blocks if present
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\s*/, '').replace(/```\s*$/, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\s*/, '').replace(/```\s*$/, '');
      }
      
      // Parse the JSON response from Gemini
      try {
        const parsedResponse = JSON.parse(jsonText);
        return parsedResponse;
      } catch (parseError) {
        console.error('JSON Parse Error:', parseError);
        console.error('Raw response:', generatedText);
        // Return a fallback response if JSON parsing fails
        return this.createFallbackResponse(`Failed to parse AI response: ${parseError}`);
      }
    } catch (error) {
      console.error('Error calling Gemini API:', error);
      throw error;
    }
  }

  private getImageAnalysisPrompt(): string {
    return `
      Analyze the provided image of a Statement of Work (SOW) document and extract information for these parameters.

      CRITICAL ANALYSIS RULES:
      1. If any section contains "N/A", "Not Applicable", "TBD", "To Be Determined", or similar placeholder text, mark it as "warning" status
      2. If a section is completely missing or empty, mark it as "fail" status
      3. For background and objective sections, they must contain at least 150 meaningful characters (excluding "N/A" type content)
      4. Look for actual substantive content, not just headings or placeholder text
      5. Verify that each section provides real, actionable information

      For each parameter, return a JSON object with:
      - status: "pass" (found with substantive content), "warning" (found but contains N/A or insufficient content), "fail" (not found or empty)
      - content: the actual extracted content (if found)
      - details: detailed explanation of the status including why it passed, failed, or has warnings

      Parameters to analyze:
      1. vendorName - Extract the vendor/service provider name
      2. effectiveDates - Find start and end dates or contract duration
      3. background - Extract background section (must be at least 150 characters of meaningful content)
      4. objective - Extract objective section (must be at least 150 characters of meaningful content)
      5. scopeOfWork - Find detailed scope of work (not just headings)
      6. preRequisites - What should TKM provide/give (specific requirements)
      7. exclusions - What the scope explicitly does not cover (specific exclusions)
      8. keyAssumptions - List key assumptions (specific assumptions, not generic statements)
      9. teamStructure - Team composition details (actual structure, not just "TBD")
      10. escalationMatrix - Escalation procedures (specific contacts and procedures)
      11. rolesResponsibilities - Define roles (specific roles and responsibilities)
      12. skillMatrix - Required skills/profiles (detailed skill requirements)
      13. kpis - Key Performance Indicators and metrics (specific measurable KPIs)
      14. sla - Service Level Agreement details (specific SLA metrics and targets)
      15. penalty - Penalty clauses (specific penalty terms and conditions)
      16. serviceWindow - Service window/operating hours (specific time windows and availability requirements)

      Return ONLY a valid JSON object in this exact format:
      {
        "vendorName": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "effectiveDates": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "background": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "objective": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "scopeOfWork": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "preRequisites": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "exclusions": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "keyAssumptions": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "teamStructure": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "escalationMatrix": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "rolesResponsibilities": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "skillMatrix": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "kpis": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "sla": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "penalty": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "serviceWindow": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"}
      }
    `;
  }

  private getTextAnalysisPrompt(content: string): string {
    return `
      Analyze the following Statement of Work (SOW) document and extract information for these parameters.

      CRITICAL ANALYSIS RULES:
      1. If any section contains "N/A", "Not Applicable", "TBD", "To Be Determined", or similar placeholder text, mark it as "warning" status
      2. If a section is completely missing or empty, mark it as "fail" status
      3. For background and objective sections, they must contain at least 150 meaningful characters (excluding "N/A" type content)
      4. Look for actual substantive content, not just headings or placeholder text
      5. Verify that each section provides real, actionable information
      6. Check for generic or template language that hasn't been customized

      For each parameter, return a JSON object with:
      - status: "pass" (found with substantive content), "warning" (found but contains N/A or insufficient content), "fail" (not found or empty)
      - content: the actual extracted content (if found)
      - details: detailed explanation of the status including why it passed, failed, or has warnings

      Parameters to analyze:
      1. vendorName - Extract the vendor/service provider name (must be specific company name, not generic)
      2. effectiveDates - Find start and end dates or contract duration (must be specific dates)
      3. background - Extract background section (must be at least 150 characters of meaningful, project-specific content)
      4. objective - Extract objective section (must be at least 150 characters of meaningful, project-specific content)
      5. scopeOfWork - Find detailed scope of work (must contain specific deliverables and activities)
      6. preRequisites - What should TKM provide/give (must list specific requirements, not generic statements)
      7. exclusions - What the scope explicitly does not cover (must list specific exclusions)
      8. keyAssumptions - List key assumptions (must contain project-specific assumptions)
      9. teamStructure - Team composition details (must show actual team structure with roles)
      10. escalationMatrix - Escalation procedures (must include specific contacts and escalation levels)
      11. rolesResponsibilities - Define roles (must detail specific roles and their responsibilities)
      12. skillMatrix - Required skills/profiles (must specify required skills and experience levels)
      13. kpis - Key Performance Indicators and metrics (must include specific, measurable KPIs)
      14. sla - Service Level Agreement details (must include specific SLA metrics, targets, and measurement methods)
      15. penalty - Penalty clauses (must include specific penalty terms, amounts, and conditions)
      16. serviceWindow - Service window/operating hours (must specify operating hours, availability requirements, and support windows)

      Return ONLY a valid JSON object in this exact format:
      {
        "vendorName": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "effectiveDates": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "background": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "objective": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "scopeOfWork": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "preRequisites": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "exclusions": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "keyAssumptions": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "teamStructure": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "escalationMatrix": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "rolesResponsibilities": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "skillMatrix": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "kpis": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "sla": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "penalty": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"},
        "serviceWindow": {"status": "pass/warning/fail", "content": "extracted content", "details": "detailed explanation"}
      }

      Document content:
      ${content.substring(0, 50000)} // Limit content to avoid token limits
    `;
  }

  private createFallbackResponse(errorDetails: string): any {
    const fallbackStatus = { status: 'fail', content: '', details: `Analysis failed: ${errorDetails}` };
    
    return {
      vendorName: fallbackStatus,
      effectiveDates: fallbackStatus,
      background: fallbackStatus,
      objective: fallbackStatus,
      scopeOfWork: fallbackStatus,
      preRequisites: fallbackStatus,
      exclusions: fallbackStatus,
      keyAssumptions: fallbackStatus,
      teamStructure: fallbackStatus,
      escalationMatrix: fallbackStatus,
      rolesResponsibilities: fallbackStatus,
      skillMatrix: fallbackStatus,
      kpis: fallbackStatus,
      sla: fallbackStatus,
      penalty: fallbackStatus,
      serviceWindow: fallbackStatus
    };
  }
}