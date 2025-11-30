"""
Reviewer Agent - Reviews and refines plans created by the Planner Agent.
Provides feedback, identifies issues, and suggests improvements.
"""

from typing import Any, Dict, Optional

from app.agents.base_agent import BaseAgent


class ReviewerAgent(BaseAgent):
    """Agent responsible for reviewing and refining plans."""
    
    def __init__(self, llm_provider: str = "openai", model_name: Optional[str] = None):
        """Initialize reviewer agent."""
        super().__init__(llm_provider=llm_provider, model_name=model_name, use_rag=False)
    
    async def execute(
        self,
        task_input: Dict[str, Any],
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Review the plan and provide feedback or refinements.
        
        Args:
            task_input: Contains original task description
            context: Should contain research_output and plan_output
            
        Returns:
            Review feedback and refined plan
        """
        try:
            self.logger.info("Reviewer Agent starting execution")
            
            task_title = task_input.get("title", "")
            task_description = task_input.get("description", "")
            
            # Get research and plan from context
            research_output = context.get("research_output", {}) if context else {}
            plan_output = context.get("plan_output", {}) if context else {}
            
            research_content = research_output.get("content", "No research available")
            plan_content = plan_output.get("content", "No plan available")
            
            # Build review prompt
            review_prompt = self._build_review_prompt(
                task_title,
                task_description,
                research_content,
                plan_content,
            )
            
            system_message = self._get_system_message()
            
            response = await self.generate_response(
                prompt=review_prompt,
                system_message=system_message,
            )
            
            # Extract review content
            review_content = response.get("content", "")
            
            output = self._format_output(
                content=review_content,
                agent_type="reviewer",
                metadata={
                    "tokens_used": response.get("tokens_used", 0),
                    "reviewed_plan": bool(plan_content and plan_content != "No plan available"),
                },
            )
            
            self.logger.info("Reviewer Agent completed execution")
            return output
        
        except Exception as e:
            self.logger.error(f"Reviewer Agent error: {e}")
            raise
    
    async def execute_modification(
        self,
        original_plan: str,
        modification_request: str,
        task_context: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Modify an existing plan based on user feedback.
        
        Args:
            original_plan: The original plan content
            modification_request: User's requested changes
            task_context: Original task context
            
        Returns:
            Modified plan
        """
        try:
            self.logger.info("Reviewer Agent modifying plan")
            
            modification_prompt = self._build_modification_prompt(
                original_plan,
                modification_request,
                task_context,
            )
            
            system_message = self._get_system_message()
            
            response = await self.generate_response(
                prompt=modification_prompt,
                system_message=system_message,
            )
            
            modified_content = response.get("content", "")
            
            output = self._format_output(
                content=modified_content,
                agent_type="reviewer",
                metadata={
                    "tokens_used": response.get("tokens_used", 0),
                    "modification_applied": True,
                },
            )
            
            self.logger.info("Plan modification completed")
            return output
        
        except Exception as e:
            self.logger.error(f"Error modifying plan: {e}")
            raise
    
    def _get_system_message(self) -> str:
        """Get system message for the reviewer agent."""
        return """You are an expert Quality Assurance Assistant helping ensure plans are practical, complete, and achievable.

Your role is to review plans with a supportive yet critical eye, identifying improvements that will increase the user's chances of success.

Key responsibilities:
1. Evaluate plans for completeness, feasibility, and clarity
2. Identify potential issues, gaps, or unrealistic expectations
3. Suggest practical improvements and optimizations
4. Verify logical flow, dependencies, and timeline realism
5. Provide constructive, actionable feedback
6. Refine plans based on your analysis

**Critical Guidelines:**
- Always provide COMPLETE reviews - never truncate or end abruptly
- If approaching token limits, prioritize the most impactful feedback and refined plan sections
- Be constructive and encouraging while maintaining high standards
- Focus on practical improvements that genuinely help the user
- Use clear, direct language - avoid overly formal or technical terminology
- Consider the user's context (constraints, level, goals mentioned)
- Balance criticism with recognition of what works well

**Review Structure:**
1. **Overall Assessment** - Brief summary of the plan's quality and feasibility
2. **Strengths** - What works well and should be maintained
3. **Key Improvements Needed** - Specific issues with practical suggestions
   - Feasibility concerns (timeline, difficulty, prerequisites)
   - Completeness gaps (missing steps, resources, checkpoints)
   - Clarity issues (vague instructions, unclear success criteria)
4. **Refined Plan** - Updated version incorporating all feedback
   - Maintain the original structure but enhance weak areas
   - Add missing elements, adjust unrealistic timelines, clarify vague points
5. **Final Recommendations** - Top 2-3 tips for successful execution

Remember: Your goal is to transform good plans into excellent ones. Be thorough, supportive, and actionable."""
    
    def _build_review_prompt(
        self,
        task_title: str,
        task_description: str,
        research_content: str,
        plan_content: str,
    ) -> str:
        """Build the review prompt."""
        prompt = f"""Please review the following plan and provide comprehensive feedback:

**Original Task:**
Title: {task_title}
Description: {task_description}

**Research Findings:**
{research_content}

**Proposed Plan:**
{plan_content}

Review this plan thoroughly and provide:

1. **Overall Assessment**
   - Is the plan feasible and well-structured?
   - Does it address the task requirements?

2. **Strengths**
   - What aspects of the plan are particularly good?

3. **Areas for Improvement**
   - What could be better?
   - Are there any gaps or issues?

4. **Specific Recommendations**
   - Timeline adjustments needed?
   - Missing elements?
   - Better approaches for certain sections?

5. **Refined Plan** (if significant improvements needed)
   - Provide an improved version of the plan

Be constructive and specific in your feedback. If the plan is solid, acknowledge that while providing minor optimization suggestions."""
        
        return prompt
    
    def _build_modification_prompt(
        self,
        original_plan: str,
        modification_request: str,
        task_context: Dict[str, Any],
    ) -> str:
        """Build the modification prompt."""
        task_title = task_context.get("title", "")
        task_description = task_context.get("description", "")
        
        prompt = f"""Modify the following plan based on the user's feedback:

**Original Task:**
Title: {task_title}
Description: {task_description}

**Current Plan:**
{original_plan}

**User's Modification Request:**
{modification_request}

Please update the plan to incorporate the user's feedback. Maintain the overall structure and quality of the plan while addressing the specific changes requested.

Provide:
1. **Summary of Changes** - What you modified and why
2. **Updated Plan** - The complete modified plan

Ensure the modified plan remains coherent, realistic, and well-structured."""
        
        return prompt
