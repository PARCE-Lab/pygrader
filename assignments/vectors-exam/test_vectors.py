import numpy as np
import pytest

from vectors import rotate, rotation_matrix, unit_vector


@pytest.mark.points(2)
def test_unit_vector():
    """unit_vector has length 1 and keeps the direction"""
    assert np.allclose(unit_vector(np.array([3.0, 4.0])), [0.6, 0.8])


def test_unit_vector_zero():
    """unit_vector rejects the zero vector"""
    with pytest.raises(ValueError):
        unit_vector(np.zeros(2))


@pytest.mark.points(3)
def test_rotation_matrix():
    """rotation_matrix is orthogonal with determinant 1"""
    R = rotation_matrix(0.7)
    assert R.shape == (2, 2)
    assert np.allclose(R @ R.T, np.eye(2))
    assert np.isclose(np.linalg.det(R), 1.0)


@pytest.mark.points(3)
def test_rotate_quarter_turn():
    """rotate by 90 degrees"""
    assert np.allclose(rotate(np.array([1.0, 0.0]), np.pi / 2), [0.0, 1.0])
