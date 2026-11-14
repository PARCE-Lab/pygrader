import pytest

from submission import average, celsius_to_fahrenheit, read_temperatures


@pytest.mark.points(2)
def test_boiling_point():
    """100 °C is 212 °F"""
    assert celsius_to_fahrenheit(100) == pytest.approx(212)


@pytest.mark.points(2)
@pytest.mark.parametrize("c, f", [(0, 32), (-40, -40), (37, 98.6)])
def test_conversions(c, f):
    """Converts other temperatures"""
    assert celsius_to_fahrenheit(c) == pytest.approx(f)


@pytest.mark.points(2)
def test_average():
    """Average of a list"""
    assert average([1, 2, 3, 4]) == pytest.approx(2.5)


def test_average_empty():
    """Average of an empty list is 0.0"""
    assert average([]) == 0.0


@pytest.mark.points(3)
def test_read_temperatures():
    """Reads temperatures.csv"""
    values = read_temperatures("temperatures.csv")
    assert values == [21.5, 19.0, 23.25, 18.0, 25.5]
    assert all(isinstance(v, float) for v in values)
