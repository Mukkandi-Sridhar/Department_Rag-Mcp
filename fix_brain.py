with open("backend/llm/brain.py", "r") as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    if i == 189:
        new_lines.append(line)
        new_lines.append("Context:\n- Today: {today}\n- Caller context:\n{_role_context(role, reg_no, profile)}\n- Available tool names: {tools_line}\n- Full tool schemas are provided separately by MCP. Choose tools autonomously when useful.\n- Tool execution enforces RBAC and ownership. If a tool denies access, explain briefly and continue helpfully.\n- Use all relevant context available to you: caller role, student_reg_no, chat history, allowed tools, and tool results.\n\nRouting:\n")
        skip = True
    elif line.strip() == "- Use available caller context first.":
        skip = False
        
    if not skip:
        new_lines.append(line)

with open("backend/llm/brain.py", "w") as f:
    f.writelines(new_lines)
