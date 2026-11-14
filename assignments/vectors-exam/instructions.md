Use **NumPy** to complete `vectors.py`.

1. **`unit_vector(v)`** returns `v` scaled to length 1. Raise `ValueError` for the zero vector.
2. **`rotation_matrix(theta)`** returns the 2×2 matrix that rotates a vector counter-clockwise by
   `theta` radians:

   ```
   R(θ) = [[cos θ, -sin θ],
           [sin θ,  cos θ]]
   ```

3. **`rotate(v, theta)`** returns `v` rotated by `theta`.

This is an exam: you see which tests pass, but not why a test fails.
