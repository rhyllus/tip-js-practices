-- Q1
SELECT t.id,t.title,t.completed,t.priority,c.name AS category_name FROM tasks t JOIN categories c ON c.id=t.category_id ORDER BY t.id;
-- Q2
SELECT id,title FROM tasks WHERE NOT completed AND priority='high' AND category_id=2 ORDER BY id;
-- Q3
SELECT id,title FROM tasks WHERE title ILIKE '%ПРОВЕР%' ORDER BY id;
-- Q4
SELECT c.id,count(t.id) FROM categories c LEFT JOIN tasks t ON c.id=t.category_id GROUP BY c.id ORDER BY c.id;
-- Q5
SELECT c.id,count(t.id) FILTER(WHERE t.completed),count(t.id) FILTER(WHERE NOT t.completed) FROM categories c LEFT JOIN tasks t ON c.id=t.category_id GROUP BY c.id ORDER BY c.id;
-- Q6
SELECT c.id,count(t.id) FROM categories c JOIN tasks t ON c.id=t.category_id GROUP BY c.id HAVING count(t.id)>=4;
-- Q7
SELECT id,title,completed,priority,category_id AS "categoryId" FROM tasks WHERE id=4;