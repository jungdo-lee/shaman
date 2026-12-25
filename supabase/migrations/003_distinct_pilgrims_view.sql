-- Efficient distinct pilgrim count via a view
-- Replaces fetching all rows client-side

CREATE VIEW distinct_pilgrims AS
SELECT DISTINCT agent_name FROM prayers;
